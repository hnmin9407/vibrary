/** 네 방향 가운데 한쪽을 고르는 칸 */
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, type LucideIcon } from 'lucide-react'
import type { Side } from '../model/types'
import type { Reset } from '../actions'
import { Choice, type Option } from './fields'

const SIDES: Option<Side>[] = [
  { value: 'left', name: '왼쪽', Icon: ArrowLeft },
  { value: 'right', name: '오른쪽', Icon: ArrowRight },
  { value: 'top', name: '위', Icon: ArrowUp },
  { value: 'bottom', name: '아래', Icon: ArrowDown }
]
const NONE = 'none'

interface SideFieldProps {
  label: string
  /** 한쪽을 고르지 않은 상태 */
  none: { name: string; Icon: LucideIcon }
  value: Side | 'mixed' | undefined
  set: (side: Side | undefined) => void
  reset: Reset
}
export const SideField = ({ label, none, value, set, reset }: SideFieldProps) => (
  <Choice
    label={label}
    named
    value={value ?? NONE}
    options={[{ value: NONE, ...none }, ...SIDES]}
    set={side => set(side === NONE ? undefined : side)}
    reset={reset}
  />
)
