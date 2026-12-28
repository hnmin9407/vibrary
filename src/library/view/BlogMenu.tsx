/** 왼쪽 메뉴의 블로그와 그 아래의 폴더. 작업을 끌어 폴더에 넣거나, 블로그로 끌어 폴더에서 꺼낸다 */
import { useState } from 'react'
import { ChevronDown, NotebookPen, Star } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { goLibrary } from '../place'
import { openFolder, useLibrary, type Client, type Folder } from '../store'
import { SideRow } from './SideRow'

interface BlogMenuProps {
  client: Client
  /** 블로그를 보고 있음 */
  open: boolean
}
const openBlog = (folder: string | null) => {
  openFolder(folder)
  goLibrary()
}
/** 즐겨찾는 폴더가 앞에 온다 */
const starredFirst = (a: Folder, b: Folder) => Number(!!b.starred) - Number(!!a.starred)

export function BlogMenu({ client, open }: BlogMenuProps) {
  const { folders, works, folder, over } = useLibrary(s => s)
  const [unfolded, setUnfolded] = useState(true)
  const mine = folders.filter(f => f.clientId === client.id).toSorted(starredFirst)
  const here = open ? mine.find(f => f.id === folder) : undefined
  const listed = mine.length > 0
  return (
    <>
      <div className="side-group" data-spot={client.id} data-over={over === client.id}>
        <SideRow
          Icon={NotebookPen}
          name="블로그"
          on={open && !(here && listed && unfolded)}
          onClick={() => openBlog(null)}
        />
        {listed && (
          <IconButton label={unfolded ? '폴더 접기' : '폴더 펼치기'} onClick={() => setUnfolded(!unfolded)}>
            <ChevronDown size={16} data-up={unfolded} />
          </IconButton>
        )}
      </div>
      {listed && unfolded && (
        <div className="side-list side-folders" role="group" aria-label="폴더 목록">
          {mine.map(({ id, name, starred }) => (
            <button
              key={id}
              aria-pressed={here?.id === id}
              data-spot={id}
              data-over={over === id}
              onClick={() => openBlog(id)}
            >
              <span>{name}</span>
              {starred && <Star size={12} />}
              <em>{works.filter(w => w.folderId === id).length}</em>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
