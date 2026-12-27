import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export interface RowHead {
  Icon: LucideIcon
  label: string
  /** 무엇을 정하는 줄인지 */
  note?: string
}
interface RowProps extends RowHead {
  /** 오른쪽 끝에 놓이는 작은 칸 */
  aside?: ReactNode
  /** 설명 아래에 놓이는 칸 */
  children?: ReactNode
}
/** 설정 하나. 아이콘, 이름과 설명, 바꾸는 칸 */
export const Row = ({ Icon, label, note, aside, children }: RowProps) => (
  <div className="setting-row">
    <Icon size={20} strokeWidth={1.6} />
    <div>
      <h4>{label}</h4>
      {note && <p>{note}</p>}
    </div>
    {aside}
    {children && <div className="fields">{children}</div>}
  </div>
)
