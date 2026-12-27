/** 보관함의 메뉴에 들어가는 것들 */
import { Plus } from 'lucide-react'
import { saveImages } from '../../editor/export'
import { mainsOf, type Theme } from '../../editor/model/theme'
import { toast } from '../../editor/store'
import type { MenuItem } from '../../editor/view/Menu'
import { endingPictures } from '../../writing/assignment'
import { duplicate, hold, removeAll, type Items } from '../clipboard'
import { goWork } from '../place'
import {
  addFolder,
  addWork,
  clientOf,
  editFolder,
  lastPart,
  moveWork,
  openFolder,
  openWork,
  titleOf,
  type Client,
  type Folder,
  type Work
} from '../store'

export const openLast = (work: Work) => goWork(work.id, lastPart(work))

/** 새로 만들 것. 거래처가 여럿이면 누구의 것인지 고른다 */
export function newItems(clients: Client[]): MenuItem[] {
  const choose = (add: (clientId: string) => void) =>
    clients.length === 1
      ? { run: () => add(clients[0].id) }
      : { more: [clients.map(c => ({ name: c.name, run: () => add(c.id) }))] }
  return [
    { name: '새 작업', Icon: Plus, ...choose(addWork) },
    { name: '새 폴더', Icon: Plus, ...choose(addFolder) }
  ]
}

/** 모든 슬라이드와 하단 공통 이미지를 모든 색으로 저장한다 */
async function saveAll(works: Work[]) {
  toast('저장 중')
  try {
    for (const work of works) {
      const doc = await openWork(work.id)
      const client = clientOf(work.clientId)!
      const extrasFor = (theme: Theme) => endingPictures(client, theme)
      await saveImages(doc, titleOf(work), { mains: mainsOf(doc.theme), extrasFor })
    }
  } catch {
    toast('저장하지 못함')
  }
}
/** 작업들을 옮길 수 있는 곳 */
function placesFor(works: Work[], folders: Folder[]): MenuItem[][] {
  const [{ clientId }] = works
  const move = (folderId?: string) => Promise.all(works.map(w => moveWork(w.id, folderId)))
  return [
    folders
      .filter(f => f.clientId === clientId)
      .map(({ id, name }) => ({ name, on: works.every(w => w.folderId === id), run: () => move(id) })),
    [
      ...(works.some(w => w.folderId) ? [{ name: '폴더에서 꺼내기', run: () => move() }] : []),
      { name: '새 폴더', Icon: Plus, run: () => addFolder(clientId, works) }
    ]
  ]
}
export const starName = (starred?: boolean) => (starred ? '즐겨찾기 해제' : '즐겨찾기')
/** 고른 폴더와 작업으로 할 수 있는 일. all: 옮길 곳을 찾을 모든 폴더 */
export function menuOf(items: Items, all: Folder[]): MenuItem[][] {
  const { works, folders } = items
  const [work] = works
  const [folder] = folders
  const drawn = works.filter(w => !w.unstarted)
  const together = !!work && !folder && works.every(w => w.clientId === work.clientId)
  const starred = folders.every(f => f.starred)
  return [
    works.length + folders.length === 1
      ? [{ name: '열기', run: () => (folder ? openFolder(folder.id) : openLast(work)) }]
      : [],
    [
      ...(work ? [{ name: '이미지 저장', off: !drawn.length, run: () => saveAll(drawn) }] : []),
      { name: '복사', run: () => hold(items) },
      { name: '복제', run: () => duplicate(items) }
    ],
    [
      ...(together ? [{ name: '이동', more: placesFor(works, all) }] : []),
      ...(folder && !work
        ? [{ name: starName(starred), run: () => folders.forEach(f => editFolder(f, { starred: !starred })) }]
        : [])
    ],
    [{ name: '지우기', again: true, run: () => removeAll(items) }]
  ]
}
