import { Menu, type MenuItem } from '../../editor/view/Menu'
import { usePopup } from '../../editor/view/usePopup'

export interface MenuPoint {
  x: number
  y: number
  /** 오른쪽으로 누른 것. 빈 곳이면 없음 */
  id?: string
}
interface ShelfMenuProps {
  at: MenuPoint
  groups: MenuItem[][]
  close: () => void
}
/** 오른쪽으로 누른 자리에 열리는 메뉴 */
export function ShelfMenu({ at: { x, y }, groups, close }: ShelfMenuProps) {
  const box = usePopup<HTMLDivElement>(true, close)
  return <Menu groups={groups} x={x} y={y} box={box} close={close} />
}
