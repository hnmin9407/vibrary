import type { LucideIcon } from 'lucide-react'

interface SideRowProps {
  Icon: LucideIcon
  name: string
  /** 지금 보고 있는 것 */
  on: boolean
  onClick: () => void
}
/** 왼쪽 메뉴의 한 줄 */
export const SideRow = ({ Icon, name, on, onClick }: SideRowProps) => (
  <button className="side-row" aria-pressed={on} onClick={onClick}>
    <Icon size={16} />
    <span>{name}</span>
  </button>
)
