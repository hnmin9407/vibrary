import type { PointerEvent, ReactNode } from 'react'
import { Ellipsis } from 'lucide-react'
import { MenuButton, type MenuItem } from '../../editor/view/Menu'
import type { Keys } from './usePicks'

/** 보관함의 고른 것과 고르는 동작 */
export interface Picking {
  picked: boolean
  pick: (keys: Keys) => void
  /** 더 보기에 나오는 것 */
  menu: MenuItem[][]
}
interface TileFaceProps extends Picking {
  open: () => void
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void
  children: ReactNode
}
/** 한 번 누르면 고르고, 두 번 누르면 연다. 키보드로 누르면 바로 연다 */
export const TileFace = ({ picked, pick, menu, open, onPointerDown, children }: TileFaceProps) => (
  <>
    <button
      className="open"
      aria-pressed={picked}
      onPointerDown={onPointerDown}
      onClick={e => (e.detail ? pick(e) : open())}
      onDoubleClick={open}
    >
      {children}
    </button>
    <MenuButton label="더 보기" className="ib" tip groups={menu}>
      <Ellipsis size={16} />
    </MenuButton>
  </>
)
