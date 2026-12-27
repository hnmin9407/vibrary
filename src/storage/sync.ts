/** 이 PC의 보관함과 서버를 같게 맞춘다. 같은 것을 두 곳에서 고쳤으면 나중에 고친 쪽을 쓰고, 다른 쪽은 버전으로 남긴다 */
import { uid } from '../editor/model/uid'
import { ask, keyOf, KINDS, note, onChange, transact, type Waiting } from './db'
import { downloadWith, usedPhotos } from './photos'
import type { Work } from './records'

/** 서버에 있는 것 하나. body가 null이면 지운 것이고, 사진은 body 없이 이름만 알린다 */
export interface Row extends Waiting {
  /** 올린 PC */
  device: string
  body: unknown
}
/** 서버가 할 일 */
export interface Cloud {
  write: (row: Row) => Promise<void>
  /** since(서버의 시각) 뒤에 바뀐 것을 계속 알린다. settled: 지금까지의 것을 모두 알렸음 */
  follow: (
    since: number,
    tell: (rows: Row[], until: number, settled: boolean) => void,
    fail: (e: unknown) => void
  ) => () => void
  putPhoto: (name: string, src: string) => Promise<void>
  getPhoto: (name: string) => Promise<string | undefined>
  dropPhoto: (name: string) => Promise<void>
}
/** 고친 뒤 올리기까지 기다리는 시간과, 올리지 못했을 때 다시 해 보는 간격 */
const PUSH_MS = 2000
const RETRY_MS = 30_000
/** 한 번에 올리는 수 */
const AT_ONCE = 4
/** 이 PC에만 적어 두는 것. 어디까지 받았는지와 이 PC의 이름 */
const CURSOR = 'sync-cursor'
const DEVICE = 'sync-device'
const PHOTO = true

/* ---------- 받기 ---------- */
type Stores = Parameters<Parameters<typeof transact>[2]>[0]
/** 밀려난 작업을 버전으로 남긴다 */
function keepLost({ versions, outbox }: Stores, { id: workId, updatedAt, savedAt, doc, manuscript }: Work) {
  for (const [part, value] of Object.entries({ doc, manuscript })) {
    if (!value) continue
    const at = savedAt?.[part as 'doc' | 'manuscript'] ?? updatedAt
    const id = uid()
    versions.put({ id, workId, at, [part]: value })
    note(outbox, { kind: 'versions', id, at })
  }
}
async function takePhoto(s: Stores, { id, body }: Row, used: () => Promise<Set<string>>) {
  if (body !== null || !(await ask(s.photos.getKey(id)))) return
  if ((await used()).has(id)) note(s.outbox, { kind: 'photos', id, at: Date.now() })
  else s.photos.delete(id)
}
/** 바뀐 작업들의 id */
async function take(rows: Row[], until: number, device: string) {
  const works: string[] = []
  await transact(
    [...KINDS, 'kv'],
    'readwrite',
    async s => {
      let names: Promise<Set<string>> | undefined
      const used = () => (names ??= usedPhotos(s).then(list => new Set(list)))
      for (const row of rows) {
        if (row.device === device) continue
        if (row.kind === 'photos') {
          await takePhoto(s, row, used)
          continue
        }
        const { kind, id, at, body } = row
        const waiting = await ask<Waiting | undefined>(s.outbox.get(keyOf(row)))
        const mine = await ask<unknown>(s[kind].get(id))
        const lost = waiting && waiting.at > at ? body : waiting && mine
        if (kind === 'works' && lost && mine && body) keepLost(s, lost as Work)
        if (waiting && waiting.at > at) continue
        s.outbox.delete(keyOf(row))
        if (body === null) s[kind].delete(id)
        else s[kind].put(body)
        if (kind === 'works') works.push(id)
      }
      if (until) s.kv.put(until, CURSOR)
    },
    { quiet: true }
  )
  return works
}

/* ---------- 올리기 ---------- */
const waitingNow = () => transact([], 'readonly', ({ outbox }) => ask<Waiting[]>(outbox.getAll()))
/** 사진을 먼저 올리고, 지울 사진은 그것을 쓰던 작업을 올린 뒤에 지운다 */
async function send(cloud: Cloud, device: string, waiting: Waiting) {
  const { kind, id } = waiting
  const value = await transact([kind], 'readonly', s => ask<unknown>(s[kind].get(id)))
  if (kind === 'photos') await (value ? cloud.putPhoto(id, value as string) : cloud.dropPhoto(id))
  const body = kind === 'photos' && value ? PHOTO : (value ?? null)
  await cloud.write({ ...waiting, device, body })
  await transact([], 'readwrite', async ({ outbox }) => {
    const now = await ask<Waiting | undefined>(outbox.get(keyOf(waiting)))
    if (now?.at === waiting.at) outbox.delete(keyOf(waiting))
  })
}
/** 하나가 실패해도 나머지는 올린다. 모두 올렸으면 true */
async function sendAll(list: Waiting[], job: (waiting: Waiting) => Promise<void>) {
  const left = [...list]
  let ok = true
  const worker = async () => {
    for (let next = left.shift(); next; next = left.shift())
      await job(next).catch(e => {
        ok = false
        console.warn('서버에 올리지 못함', e)
      })
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  return ok
}

/* ---------- 잇기 ---------- */
interface Hooks {
  /** 서버에서 받은 것을 보관함에 넣었음. works는 바뀐 작업들 */
  pulled: (works: string[]) => void
  /** 올리거나 받지 못하고 있는지 */
  failing: (failing: boolean) => void
}
const heldState = (fresh: string) =>
  transact(['kv'], 'readwrite', async ({ kv }) => {
    const device = (await ask<string | undefined>(kv.get(DEVICE))) ?? fresh
    kv.put(device, DEVICE)
    return { device, since: await ask<number | undefined>(kv.get(CURSOR)) }
  })

/** 이 PC에서 처음 이으면 서버의 것을 모두 받을 때까지 기다린다. 돌려준 flush는 남은 것을 모두 올렸으면 true */
export async function connect(cloud: Cloud, { pulled, failing }: Hooks) {
  const { device, since } = await heldState(uid('d'))
  downloadWith(cloud.getPhoto)
  let timer = 0
  let settled = false
  let sending: Promise<boolean> = Promise.resolve(true)
  const push = async () => {
    clearTimeout(timer)
    const list = await waitingNow()
    const drops = await transact(['photos'], 'readonly', async ({ photos }) => {
      const held = new Set(await ask(photos.getAllKeys()))
      return new Set(list.filter(({ kind, id }) => kind === 'photos' && !held.has(id)))
    })
    const steps = [
      list.filter(w => w.kind === 'photos' && !drops.has(w)),
      list.filter(w => w.kind !== 'photos'),
      [...drops]
    ]
    let ok = true
    for (const step of steps) ok &&= await sendAll(step, waiting => send(cloud, device, waiting))
    failing(!ok)
    if (!ok) timer = window.setTimeout(flush, RETRY_MS)
    return ok
  }
  const flush = () => (sending = sending.then(push, push))
  const schedule = () => {
    if (!settled) return
    clearTimeout(timer)
    timer = window.setTimeout(flush, PUSH_MS)
  }
  onChange(schedule)
  window.addEventListener('online', schedule)

  let taking: Promise<void> = Promise.resolve()
  const ready = new Promise<void>((resolve, reject) => {
    const fail = (e: unknown) => {
      failing(true)
      reject(e)
    }
    cloud.follow(
      since ?? 0,
      (rows, until, all) => {
        taking = taking
          .then(async () => {
            const works = await take(rows, until, device)
            if (rows.some(row => row.device !== device)) pulled(works)
            if (!all || settled) return
            // 서버의 것을 받기 전에 올리면 다른 PC에서 고친 것을 덮어쓴다
            settled = true
            schedule()
            resolve()
          })
          .catch(fail)
      },
      fail
    )
  })
  if (since === undefined) await ready
  else ready.catch(() => {})
  return { flush }
}
/** 이 PC에서 보관함을 지운다. 서버의 것은 그대로다 */
export const forget = () =>
  transact(
    [...KINDS, 'kv'],
    'readwrite',
    async s => {
      for (const kind of KINDS) s[kind].clear()
      s.outbox.clear()
      s.kv.delete(CURSOR)
      s.kv.delete(DEVICE)
    },
    { quiet: true }
  )
