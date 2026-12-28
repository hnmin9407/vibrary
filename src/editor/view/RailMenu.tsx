/** 왼쪽 끝의 메뉴 */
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
  /** 열린 화면 */
  pane: P
  open: (pane: P) => void
}
export const RailMenu = <P,>({ items, pane, open }: RailMenuProps<P>) => (
  <nav className="rail" aria-label="메뉴">
    {items.map(({ name, Icon, panes }) => (
      <button key={name} aria-pressed={panes.includes(pane)} onClick={() => open(panes[0])}>
        <Icon {...ICON} />
        {name}
      </button>
    ))}
    <div className="rail-foot">
      <ModeButton />
    </div>
  </nav>
)
