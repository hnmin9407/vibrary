/** 패널이 함께 쓰는 입력 부품 */
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Reset } from '../actions'
import { useReset } from './resets'

/** 누르는 동안 글 칸의 선택이 풀리지 않게 한다 */
export const keepFocus = (e: MouseEvent) => e.preventDefault()

export const PaneHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="head">
    <h2>{title}</h2>
    {children}
  </header>
)

/** 바꿔도 화면이 달라지지 않는 칸은 누를 수 없게 하고 흐리게 보인다 */
export const Idle = ({ when, children }: { when: boolean; children: ReactNode }) => (
  <fieldset className="idle" disabled={when}>
    {children}
  </fieldset>
)

interface IconButtonProps {
  label: string
  on?: boolean
  disabled?: boolean
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}
export const IconButton = ({ label, on, ...rest }: IconButtonProps) => (
  <button
    type="button"
    className="ib"
    data-tip={label}
    aria-label={label}
    aria-pressed={on}
    onMouseDown={keepFocus}
    {...rest}
  />
)

export interface Option<T> {
  value: T
  name: string
  Icon?: LucideIcon
}
interface ChoiceProps<T> {
  label: string
  /** 앞에 이름을 보일지 */
  named?: boolean
  /** undefined: 아직 아무것도 고르지 않음, 'mixed': 고른 것들의 값이 서로 다름 */
  value: T | 'mixed' | undefined
  options: Option<T>[]
  set: (v: T) => void
  reset: Reset
}
export function Choice<T extends string | number>({ label, named, value, options, set, reset }: ChoiceProps<T>) {
  useReset(reset)
  const at = options.findIndex(o => o.value === value)
  const buttons = (
    <div
      className="seg choice"
      role="group"
      aria-label={label}
      data-chosen={at >= 0}
      style={{ '--count': options.length, '--at': at } as CSSProperties}
    >
      {options.map(({ value: v, name, Icon }) => (
        <button
          key={v}
          type="button"
          data-tip={Icon && name}
          aria-label={name}
          aria-pressed={v === value}
          onMouseDown={keepFocus}
          onClick={() => set(v)}
        >
          {Icon ? <Icon size={16} /> : name}
        </button>
      ))}
    </div>
  )
  if (!named) return buttons
  return (
    <div className="named">
      <span>{label}</span>
      {buttons}
    </div>
  )
}

interface ToggleProps {
  label: string
  /** 앞에 이름을 보일지 */
  named?: boolean
  /** 'mixed': 고른 것들의 값이 서로 다름 */
  value: boolean | 'mixed'
  set: (v: boolean) => void
  reset: Reset
}
export function Toggle({ label, named = true, value, set, reset }: ToggleProps) {
  useReset(reset)
  return (
    <button
      type="button"
      className="field toggle"
      role="switch"
      aria-label={label}
      aria-checked={value}
      onClick={() => set(value !== true)}
    >
      {named && <span>{label}</span>}
      <i />
    </button>
  )
}
