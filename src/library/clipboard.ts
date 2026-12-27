/** 고른 폴더와 작업을 한꺼번에 다루는 동작. 복사한 것은 새로 고치기 전까지 기억한다 */
import { toast } from '../editor/store'
import { copyFolder, copyWork, library, removeFolder, removeWork, type Folder, type Work } from './store'

export interface Items {
  works: Work[]
  folders: Folder[]
}
let held = { works: [] as string[], folders: [] as string[] }

const idsOf = (list: { id: string }[]) => list.map(o => o.id)
export function hold({ works, folders }: Items) {
  held = { works: idsOf(works), folders: idsOf(folders) }
}
export const canPaste = () => held.works.length + held.folders.length > 0

/** 지금 보고 있는 곳에 붙여 넣고, 새로 생긴 것의 id를 돌려준다. 모두 볼 때는 원래 거래처에 넣는다 */
export async function paste() {
  const { works, folders, shown, folder } = library()
  const into = folders.find(f => f.id === folder)
  const made: string[] = []
  if (into && held.folders.length) toast('폴더 안에는 폴더를 넣을 수 없음')
  for (const f of folders) if (!into && held.folders.includes(f.id)) made.push(await copyFolder(f, shown ?? f.clientId))
  for (const work of works)
    if (held.works.includes(work.id))
      made.push(await copyWork(work, { clientId: into?.clientId ?? shown ?? work.clientId, folderId: into?.id }))
  return made
}
export async function duplicate({ works, folders }: Items) {
  for (const folder of folders) await copyFolder(folder)
  for (const work of works) await copyWork(work)
}
export async function removeAll({ works, folders }: Items) {
  for (const { id } of folders) await removeFolder(id)
  for (const { id } of works) await removeWork(id)
}
