/** 왼쪽 끝의 메뉴 */
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ModeButton } from './ModeButton'

const ICON = { size: 20, strokeWidth: 1.7 }

/** panes: 이 메뉴에 속한 화면들. 누르면 첫째 화면을 연다 */
export interface RailItem<P> {
  name: string
  Icon: LucideIcon
  panes: [P, ...P[]]
}
interface RailMenuProps<P> {
  items: RailItem<P>[]
  /** 메뉴에 없는 것을 보고 있으면 null */
  pane: P | null
  open: (pane: P) => void
  /** 메뉴 아래에 덧붙이는 것 */
  children?: ReactNode
  /** 화면 밝기 단추 아래에 놓이는 것 */
  foot?: ReactNode
}
export const RailMenu = <P,>({ items, pane, open, children, foot }: RailMenuProps<P>) => (
  <nav className="rail" aria-label="메뉴">
    {items.map(({ name, Icon, panes }) => (
      <button key={name} aria-pressed={pane !== null && panes.includes(pane)} onClick={() => open(panes[0])}>
        <Icon {...ICON} />
        {name}
      </button>
    ))}
    {children}
    <div className="rail-foot">
      <ModeButton />
      {foot}
    </div>
  </nav>
)
