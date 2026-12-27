/** 거래처, 작업, 버전 기록을 읽고 쓴다. 저장된 거래처와 작업, 버전의 사진은 이름만 들어 있다 */
import type { JSONContent } from '@tiptap/core'
import type { Doc } from '../editor/model/types'
import type { Picture, Theme } from '../editor/model/theme'
import { uid } from '../editor/model/uid'
import type { EndingId } from '../manuscript/endings'
import type { Brief, Writing } from '../writing/types'
import { ask, transact } from './db'
import { pack, photosIn, putPhotos, unpack } from './photos'
import { upgrade, type Renew, type SavedDoc } from './upgrade'
import { upgradeClient } from './upgradeClient'
import { upgradeWork } from './upgradeWork'

/** 거래처에 올려 둔 이미지 */
export interface ClinicPhoto extends Picture {
  id: string
  /** 다른 메인색에서 대신 보일 이미지. 메인색의 차례(1부터)로 찾는다 */
  colors?: Record<number, Picture>
}
export interface Client {
  id: string
  name: string
  /** 새 작업이 시작하는 디자인과 크기 */
  theme: Theme
  w: number
  h: number
  /** 즐겨 쓰는 레이아웃 */
  favorites: string[]
  /** 원고 설정. 정한 적이 없으면 없다 */
  writing?: Writing
  /** 원고 중간에 넣을 병원 이미지들 */
  photos?: ClinicPhoto[]
  /** 원고 하단에 넣을 이미지들 */
  banners?: Partial<Record<EndingId, ClinicPhoto[]>>
  createdAt: number
}
/** 거래처의 작업을 묶는 폴더 */
export interface Folder {
  id: string
  clientId: string
  name: string
  /** 왼쪽 끝의 메뉴에서 바로 엶 */
  starred?: boolean
  createdAt: number
  updatedAt: number
}
/** 작업을 이루는 것. 따로 저장하고 버전도 따로 남긴다 */
export interface Parts {
  /** 슬라이드 */
  doc: Doc
  /** 원고. 첫 블록이 제목이다 */
  manuscript: JSONContent
}
export type Part = keyof Parts

export interface Work {
  id: string
  clientId: string
  /** 들어 있는 폴더 */
  folderId?: string
  /** null이면 원고나 첫 슬라이드의 제목을 쓴다 */
  title: string | null
  createdAt: number
  updatedAt: number
  /** 저마다 마지막으로 저장한 때 */
  savedAt?: Partial<Record<Part, number>>
  doc: Doc
  manuscript?: JSONContent
  /** 원고를 쓰기 전에 정한 것 */
  brief?: Brief
  /** 처음 놓인 슬라이드를 아직 고치지 않음 */
  unstarted?: boolean
}
export type Version<P extends Part = Part> = { id: string; workId: string; at: number } & Pick<Parts, P>

/** 버전을 남기는 간격과 작업마다 남기는 개수 */
const VERSION_EVERY_MS = 10 * 60 * 1000
const VERSION_LIMIT = 30

export async function readAll() {
  const rows = await transact(['clients', 'folders', 'works'], 'readonly', async ({ clients, folders, works }) => ({
    clients: await ask<Client[]>(clients.getAll()),
    folders: await ask<Folder[]>(folders.getAll()),
    works: await ask<Work[]>(works.getAll())
  }))
  return {
    ...rows,
    clients: (await unpack(rows.clients)).map(upgradeClient),
    works: rows.works.map(upgradeWork)
  }
}
export async function putClient(client: Client) {
  const { value, photos } = await pack(client)
  await transact(['clients', 'photos'], 'readwrite', async s => {
    await putPhotos(s.photos, photos)
    s.clients.put(value)
  })
}
export const putFolder = (folder: Folder) =>
  transact(['folders'], 'readwrite', ({ folders }) => ask(folders.put(folder)))
/** 폴더만 지우고 안의 작업은 남긴다 */
export const dropFolder = (id: string) =>
  transact(['folders', 'works'], 'readwrite', async ({ folders, works }) => {
    for (const w of await ask<Work[]>(works.getAll())) if (w.folderId === id) works.put({ ...w, folderId: undefined })
    folders.delete(id)
  })

/** 사진까지 갖춘, 지금 형식의 글 */
export const openDoc = async (doc: SavedDoc, renew: Renew) => upgrade(await unpack(doc), renew)

type NewWork = Pick<Work, 'clientId' | 'folderId' | 'title' | 'doc' | 'manuscript' | 'brief' | 'unstarted'>
export async function createWork(given: NewWork, more?: Client) {
  const { value, photos } = await pack(given.doc)
  const now = Date.now()
  const work: Work = { ...given, id: uid(), createdAt: now, updatedAt: now, doc: value }
  await transact(['kv', 'clients', 'works', 'photos'], 'readwrite', async s => {
    await putPhotos(s.photos, photos)
    s.works.put(work)
    // 보관함이 없던 때의 작업을 옮길 때는 거래처도 함께 만들고 원래 것을 지운다
    if (more) {
      s.clients.put(more)
      s.kv.delete('draft')
    }
  })
  return work
}
export const readDraft = () => transact(['kv'], 'readonly', ({ kv }) => ask<SavedDoc | undefined>(kv.get('draft')))

const historyOf = async (versions: IDBObjectStore, workId: string) =>
  (await ask<Version[]>(versions.index('workId').getAll(workId))).toSorted((a, b) => b.at - a.at)
const isOf =
  <P extends Part>(part: P) =>
  (version: object): version is Version<P> =>
    part in version
export const readVersions = <P extends Part>(workId: string, part: P) =>
  transact(['versions'], 'readonly', async ({ versions }) => (await historyOf(versions, workId)).filter(isOf(part)))

interface SaveOptions {
  /** 간격과 상관없이 지금까지의 모습을 버전으로 남긴다 */
  keep?: boolean
}
/** 하나를 저장하고, 앞서 저장한 모습을 간격을 두고 버전으로 남긴다. 지운 작업이면 undefined */
export async function savePart<P extends Part>(
  id: string,
  part: P,
  given: Parts[P],
  { keep = false }: SaveOptions = {}
) {
  const { value, photos } = await pack(given)
  return transact(['works', 'versions', 'photos'], 'readwrite', async s => {
    const last = await ask<Work | undefined>(s.works.get(id))
    if (!last) return
    await putPhotos(s.photos, photos)
    const history = (await historyOf(s.versions, id)).filter(isOf(part))
    const at = last.savedAt?.[part] ?? last.updatedAt
    if (last[part] && (keep || at - (history[0]?.at ?? 0) >= VERSION_EVERY_MS)) {
      s.versions.put({ id: uid(), workId: id, at, [part]: last[part] })
      for (const old of history.slice(VERSION_LIMIT - 1)) s.versions.delete(old.id)
    }
    const now = Date.now()
    const work: Work = {
      ...last,
      [part]: value,
      savedAt: { ...last.savedAt, [part]: now },
      updatedAt: now,
      unstarted: last.unstarted && part !== 'doc'
    }
    s.works.put(work)
    return work
  })
}
/** 버전을 남기지 않고 고친다. doc은 사진의 이름만 든, 저장된 글이다 */
export const patchWork = (
  id: string,
  patch: Partial<Pick<Work, 'folderId' | 'title' | 'brief' | 'unstarted' | 'doc'>>
) =>
  transact(['works'], 'readwrite', async ({ works }) => {
    const work = await ask<Work>(works.get(id))
    await ask(works.put({ ...work, ...patch }))
  })
type WorkStores = Record<'works' | 'versions', IDBObjectStore>
async function eraseWork({ works, versions }: WorkStores, id: string) {
  for (const { id: old } of await historyOf(versions, id)) versions.delete(old)
  works.delete(id)
}
export const dropWork = (id: string) => transact(['works', 'versions'], 'readwrite', s => eraseWork(s, id))
/** 거래처와 그 폴더, 작업, 버전을 지운다 */
export const dropClient = (id: string) =>
  transact(['clients', 'folders', 'works', 'versions'], 'readwrite', async s => {
    for (const f of await ask<Folder[]>(s.folders.getAll())) if (f.clientId === id) s.folders.delete(f.id)
    for (const w of await ask<Work[]>(s.works.getAll())) if (w.clientId === id) await eraseWork(s, w.id)
    s.clients.delete(id)
  })

/** 어디에도 쓰이지 않는 사진을 지운다 */
export const sweepPhotos = () =>
  transact(['clients', 'works', 'versions', 'photos'], 'readwrite', async s => {
    const rows = [s.clients, s.works, s.versions].map(store => ask<unknown[]>(store.getAll()))
    const used = new Set(photosIn(await Promise.all(rows)))
    for (const name of await ask(s.photos.getAllKeys())) if (!used.has(String(name))) s.photos.delete(name)
  })
