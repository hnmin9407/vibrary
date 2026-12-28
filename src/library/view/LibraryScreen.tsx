/** 블로그 메뉴: 고른 거래처의 폴더와 작업 */
import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { ChevronLeft, Plus, Search, Star } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { DraftInput } from '../../editor/view/inputs'
import { canPaste, hold, paste } from '../clipboard'
import { useOpenedPlace } from '../open'
import {
  addWork,
  editFolder,
  openFolder,
  removeFolder,
  shownClient,
  titleOf,
  useLibrary,
  type Client,
  type Work
} from '../store'
import { AddMenu } from './AddMenu'
import { FolderTile } from './FolderTile'
import { menuOf, newItems, starName } from './menus'
import { RemoveButton } from './RemoveButton'
import { ShelfMenu, type MenuPoint } from './ShelfMenu'
import { usePicks, type Keys } from './usePicks'
import { useShelfKeys } from './useShelfKeys'
import { useWorkDrag } from './useWorkDrag'
import { WorkTile } from './WorkTile'

/** 편집 창이 위에 떠 있는 동안에는 뒤에서 움직이지 않게 뜨기 전의 모습을 지킨다 */
function useSeen(covered: boolean) {
  const now = useLibrary(s => s)
  const [seen, setSeen] = useState(now)
  if (!covered && seen !== now) setSeen(now)
  return seen
}

export function LibraryScreen() {
  const covered = !!useOpenedPlace()
  const seen = useSeen(covered)
  const client = shownClient(seen)
  return client ? <Shelf client={client} seen={seen} covered={covered} /> : <main className="shelf" />
}

interface ShelfProps {
  client: Client
  seen: ReturnType<typeof useSeen>
  covered: boolean
}
function Shelf({ client, seen: { folders, works, over, ...open }, covered }: ShelfProps) {
  const [find, setFind] = useState('')
  const [menu, setMenu] = useState<MenuPoint | null>(null)
  const shelf = useRef<HTMLElement>(null)
  const { picks, area, pick, pickOnly, sweep } = usePicks(shelf, `${client.id} ${open.folder}`)
  const { dragged, pickUp } = useWorkDrag(shelf)
  const folder = folders.find(f => f.id === open.folder)
  const word = find.trim().toLowerCase()
  const matches = (name: string) => name.toLowerCase().includes(word)
  const mine = folders.filter(f => f.clientId === client.id)
  const inFolder = (w: Work) => folders.some(f => f.id === w.folderId)
  // 폴더에 든 작업은 폴더를 열거나 찾을 때 보인다
  const found = works.filter(
    w => (folder ? w.folderId === folder.id : w.clientId === client.id && (word || !inFolder(w))) && matches(titleOf(w))
  )
  const tiles = folder ? [] : mine.filter(f => matches(f.name))
  const itemsOf = (ids: ReadonlySet<string>) => ({
    works: found.filter(w => ids.has(w.id)),
    folders: tiles.filter(f => ids.has(f.id))
  })
  /** 고른 것 가운데 하나면 고른 것 모두, 아니면 그것 하나 */
  const withPicked = (id: string) => itemsOf(picks.has(id) ? picks : new Set([id]))
  const picking = (id: string) => ({
    picked: picks.has(id),
    pick: (keys: Keys) => pick(id, keys),
    menu: menuOf(withPicked(id), folders)
  })
  const lift = (e: PointerEvent<HTMLElement>, { id }: Work) =>
    pickUp(e, () => {
      if (!picks.has(id)) pickOnly([id])
      return withPicked(id).works
    })
  /** 폴더는 빼고 작업만 모두 고른다 */
  const pickWorks = () => pickOnly(found.map(w => w.id))
  const pasteHere = async () => pickOnly(await paste())
  const keys = {
    KeyA: pickWorks,
    KeyC: () => {
      if (picks.size) hold(itemsOf(picks))
    },
    KeyV: pasteHere,
    Escape: () => pickOnly([])
  }
  useShelfKeys(keys, covered || !!menu)
  const openMenu = (e: MouseEvent) => {
    const target = e.target as Element
    if (target.closest('header')) return
    e.preventDefault()
    const id = target.closest<HTMLElement>('[data-item]')?.dataset.item
    if (!id || !picks.has(id)) pickOnly(id ? [id] : [])
    setMenu({ x: e.clientX, y: e.clientY, id })
  }
  /** 빈 곳에서 할 수 있는 일 */
  const placeMenu = () => [
    folder ? [{ name: '새 작업', Icon: Plus, run: () => addWork(client.id, folder.id) }] : newItems(client.id),
    [
      { name: '붙여넣기', off: !canPaste(), run: pasteHere },
      { name: '전체 선택', off: !found.length, run: pickWorks }
    ]
  ]
  return (
    <>
      <main className="shelf scroll" ref={shelf} onPointerDown={sweep} onContextMenu={openMenu}>
        <header>
          {folder && (
            <IconButton label="뒤로" onClick={() => openFolder(null)}>
              <ChevronLeft size={18} />
            </IconButton>
          )}
          <h1>
            {folder ? (
              <DraftInput
                key={folder.id}
                label="폴더 이름"
                value={folder.name}
                apply={text => {
                  if (text.trim()) void editFolder(folder, { name: text.trim() })
                }}
                focused={open.fresh === folder.id}
              />
            ) : (
              '블로그'
            )}
          </h1>
          {folder && (
            <>
              <IconButton
                label={starName(folder.starred)}
                on={!!folder.starred}
                onClick={() => editFolder(folder, { starred: !folder.starred })}
              >
                <Star size={17} />
              </IconButton>
              <RemoveButton label="폴더 지우기" remove={() => removeFolder(folder.id)} />
            </>
          )}
          <label className="field boxed">
            <Search size={15} />
            <input aria-label="작업 찾기" value={find} onChange={e => setFind(e.target.value)} />
          </label>
          <AddMenu clientId={client.id} folder={folder} />
        </header>
        {tiles.length > 0 && (
          <section aria-label="폴더">
            <h2>폴더</h2>
            <div className="works">
              {tiles.map(f => (
                <FolderTile
                  key={f.id}
                  folder={f}
                  count={works.filter(w => w.folderId === f.id).length}
                  over={over === f.id}
                  {...picking(f.id)}
                />
              ))}
            </div>
          </section>
        )}
        {byMonth(found).map(([month, list]) => (
          <section key={month} aria-label={month}>
            <h2>{month}</h2>
            <div className="works">
              {list.map(work => (
                <WorkTile
                  key={work.id}
                  work={work}
                  dragged={dragged.includes(work.id)}
                  pickUp={e => lift(e, work)}
                  {...picking(work.id)}
                />
              ))}
            </div>
          </section>
        ))}
        {area && <div className="marquee" style={{ left: area.x, top: area.y, width: area.w, height: area.h }} />}
      </main>
      {menu && (
        <ShelfMenu at={menu} groups={menu.id ? picking(menu.id).menu : placeMenu()} close={() => setMenu(null)} />
      )}
    </>
  )
}

const MONTH = new Intl.DateTimeFormat('ko', { year: 'numeric', month: 'long' })
/** 만든 달로 묶고, 최근 것부터 보인다 */
function byMonth(works: Work[]) {
  const months = new Map<string, Work[]>()
  for (const work of works.toSorted((a, b) => b.createdAt - a.createdAt)) {
    const month = MONTH.format(work.createdAt)
    months.set(month, [...(months.get(month) ?? []), work])
  }
  return [...months]
}
