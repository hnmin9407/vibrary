/** 편집 창 바깥의 화면 틀: 위쪽 막대, 왼쪽 끝의 메뉴, 즐겨찾는 폴더 */
import type { ReactNode } from 'react'
import { Cross, Folder as FolderIcon, NotebookPen, Settings } from 'lucide-react'
import { useSession } from '../../cloud/session'
import { IconButton } from '../../editor/view/fields'
import { RailMenu, type RailItem } from '../../editor/view/RailMenu'
import { Brand, TopBar } from '../../editor/view/TopBar'
import { useOpenedPlace } from '../open'
import { goClient, goLibrary, goSettings } from '../place'
import { clientOf, library, openFolder, openStarred, useLibrary } from '../store'

type MainMenu = 'blog' | 'client'
/** 설정은 메뉴의 맨 아래에 따로 있다 */
type Screen = MainMenu | 'settings'
const MENUS: RailItem<MainMenu>[] = [
  { name: '거래처', Icon: Cross, panes: ['client'] },
  { name: '블로그', Icon: NotebookPen, panes: ['blog'] }
]
const open = (menu: MainMenu) => {
  if (menu === 'client') return goClient(library().shown)
  openFolder(null)
  goLibrary()
}

export function Frame({ menu, children }: { menu: Screen; children: ReactNode }) {
  const { failing } = useSession()
  const covered = !!useOpenedPlace()
  const starred = useLibrary(s => s.folders).filter(f => f.starred)
  const folder = useLibrary(s => s.folder)
  /** 지금 보고 있는 즐겨찾는 폴더 */
  const here = menu === 'blog' ? starred.find(f => f.id === folder) : undefined
  return (
    <div className="app library" data-menu={menu} inert={covered}>
      <TopBar start={<Brand />} problem={failing ? '서버에 저장하지 못함' : null} />
      <RailMenu
        items={MENUS}
        pane={here || menu === 'settings' ? null : menu}
        open={open}
        foot={
          <IconButton label="설정" on={menu === 'settings'} onClick={goSettings}>
            <Settings size={20} strokeWidth={1.7} />
          </IconButton>
        }
      >
        {starred.length > 0 && (
          <div className="starred-folders" role="group" aria-label="즐겨찾는 폴더">
            {starred.map(f => (
              <button
                key={f.id}
                aria-pressed={f === here}
                data-tip={`${clientOf(f.clientId)?.name} · ${f.name}`}
                onClick={() => {
                  openStarred(f)
                  goLibrary()
                }}
              >
                <FolderIcon size={20} strokeWidth={1.7} />
                <span>{f.name}</span>
              </button>
            ))}
          </div>
        )}
      </RailMenu>
      {children}
    </div>
  )
}
