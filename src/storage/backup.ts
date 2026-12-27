/** 보관함 전체를 파일 하나로 저장하고 불러온다. 한 줄에 기록 하나씩 적는다 */
import { ask, transact, type StoreName } from './db'

const KINDS = ['clients', 'folders', 'works', 'versions', 'photos'] satisfies StoreName[]
type Kind = (typeof KINDS)[number]
interface Row {
  kind: Kind
  /** 사진의 이름 */
  name?: string
  value: unknown
}
const HEAD = JSON.stringify({ app: 'vibrary-studio', backup: 1 })

export async function writeBackup(): Promise<Blob> {
  const rows = await transact(KINDS, 'readonly', async s => {
    const names = await ask(s.photos.getAllKeys())
    const lists = await Promise.all(KINDS.map(kind => ask<unknown[]>(s[kind].getAll())))
    return lists.flatMap((list, i) =>
      list.map((value, j): Row => {
        const kind = KINDS[i]
        return kind === 'photos' ? { kind, name: String(names[j]), value } : { kind, value }
      })
    )
  })
  return new Blob([HEAD, ...rows.map(row => `\n${JSON.stringify(row)}`)], { type: 'application/x-ndjson' })
}

/** 마지막으로 백업한 때. 이 PC에만 적어 둔다 */
const LAST = 'backup-at'
export const readBackupTime = () => transact(['kv'], 'readonly', ({ kv }) => ask<number | undefined>(kv.get(LAST)))
export const writeBackupTime = (at: number) => transact(['kv'], 'readwrite', ({ kv }) => ask(kv.put(at, LAST)))

/** 언제 고친 기록인지 */
const timeOf = (value: unknown) => {
  const { updatedAt = 0, createdAt = 0, at = 0 } = value as Record<string, number | undefined>
  return Math.max(updatedAt, createdAt, at)
}
/** 없는 기록은 더하고, 있는 기록은 파일의 것이 더 새로울 때만 바꾼다 */
export async function readBackup(file: Blob) {
  const [head, ...lines] = (await file.text()).split('\n')
  if (head !== HEAD) throw new Error('백업 파일이 아님')
  const rows = lines.map(line => JSON.parse(line) as Row)
  await transact(KINDS, 'readwrite', async s => {
    for (const { kind, name, value } of rows) {
      if (kind === 'photos') s.photos.put(value, name)
      else {
        const mine = await ask<unknown>(s[kind].get((value as { id: string }).id))
        if (!mine || timeOf(value) > timeOf(mine)) s[kind].put(value)
      }
    }
  })
}
