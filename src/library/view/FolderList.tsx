/** 왼쪽 메뉴의 폴더 목록. 찾는 동안에는 찾은 작업을 든 폴더 아래에 함께 보인다 */
import { Fragment, useEffect, useRef, type CSSProperties } from 'react'
import { FileText, Folder as FolderIcon } from 'lucide-react'
import { finder } from '../find'
import { titleOf, useLibrary, type Client, type Folder, type Work } from '../store'
import { openLast } from './menus'

interface FolderListProps {
  client: Client
  folders: Folder[]
  /** 지금 보고 있는 폴더 */
  here?: string
  open: (folder: string) => void
}
export function FolderList({ client, folders, here, open }: FolderListProps) {
  const { works, find } = useLibrary(s => s)
  const { word, matches } = finder(find)
  const found = word ? works.filter(w => w.clientId === client.id && matches(titleOf(w))) : []
  const outside = found.filter(w => !folders.some(f => f.id === w.folderId))
  return (
    <div className="side-list side-folders" role="group" aria-label="폴더 목록">
      {folders.map((folder, i) => {
        const inside = found.filter(w => w.folderId === folder.id)
        return (
          <Fragment key={folder.id}>
            <FolderRow
              folder={folder}
              order={i}
              on={here === folder.id}
              out={!matches(folder.name) && !inside.length}
              open={() => open(folder.id)}
            />
            {inside.map(work => (
              <FoundWork key={work.id} work={work} nested />
            ))}
          </Fragment>
        )
      })}
      {outside.map(work => (
        <FoundWork key={work.id} work={work} />
      ))}
    </div>
  )
}

interface FolderRowProps {
  folder: Folder
  /** 차례로 나타나는 순서 */
  order: number
  on: boolean
  /** 찾는 말과 맞지 않아 숨음 */
  out: boolean
  open: () => void
}
function FolderRow({ folder: { id, name }, order, on, out, open }: FolderRowProps) {
  const { works, over, find } = useLibrary(s => s)
  const row = useRef<HTMLButtonElement>(null)
  // 폴더가 많으면 연 폴더가 보이는 곳까지 넘긴다
  useEffect(() => {
    if (on) row.current!.scrollIntoView({ block: 'nearest' })
  }, [on])
  return (
    <button
      ref={row}
      aria-pressed={on}
      data-spot={id}
      data-over={over === id}
      data-out={out}
      style={{ '--i': order } as CSSProperties}
      onClick={open}
    >
      {find !== null && <FolderIcon size={16} />}
      <span>{name}</span>
      <em>{works.filter(w => w.folderId === id).length || null}</em>
    </button>
  )
}

const FoundWork = ({ work, nested }: { work: Work; nested?: boolean }) => (
  <button className="found-work" data-nested={nested} onClick={() => openLast(work)}>
    <FileText size={16} />
    <span>{titleOf(work)}</span>
  </button>
)
