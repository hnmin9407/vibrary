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
  /** 열린 화면. 닫았으면 null */
  pane: P | null
  /** on: 이미 열린 메뉴를 누름 */
  open: (pane: P, on: boolean) => void
}
export const RailMenu = <P,>({ items, pane, open }: RailMenuProps<P>) => (
  <nav className="rail" aria-label="메뉴">
    {items.map(({ name, Icon, panes }) => {
      const on = pane !== null && panes.includes(pane)
      return (
        <button key={name} aria-pressed={on} onClick={() => open(panes[0], on)}>
          <Icon {...ICON} />
          {name}
        </button>
      )
    })}
    <div className="rail-foot">
      <ModeButton />
    </div>
  </nav>
)
