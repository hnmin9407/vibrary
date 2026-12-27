/** 직접 써넣는 칸과 숫자를 조절하는 막대 */
import { Minus, Plus, type LucideIcon } from 'lucide-react'
import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Reset } from '../actions'
import { clamp, round } from '../model/geometry'
import { endMerge } from '../store'
import { IconButton } from './fields'
import { Presets } from './Presets'
import { useReset } from './resets'

interface DraftInputProps {
  label: string
  value: string
  /** 다 쓴 글을 적용한다 */
  apply: (text: string) => void
  /** 위아래 방향키 */
  step?: (by: number, text: string) => void
  /** 나타나자마자 쓸 수 있게 한다 */
  focused?: boolean
}
/** 쓰는 동안에는 그대로 두고, Enter를 누르거나 칸을 벗어나면 적용한다 */
export function DraftInput({ label, value, apply, step, focused }: DraftInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const finish = (text: string) => {
    if (draft == null) return
    setDraft(null)
    if (text !== value) apply(text)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      // 막지 않으면 Enter가 글 칸으로 이어져 고른 글자를 지운다
      e.preventDefault()
      e.currentTarget.blur()
    } else if (e.key === 'Escape') {
      e.stopPropagation()
      setDraft(null)
    } else if (step && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault()
      setDraft(null)
      step((e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1), draft ?? value)
    }
  }
  return (
    <input
      aria-label={label}
      autoFocus={focused}
      value={draft ?? value}
      onFocus={e => e.target.select()}
      onChange={e => setDraft(e.target.value)}
      onBlur={e => finish(e.target.value)}
      onKeyDown={onKeyDown}
    />
  )
}
export const DraftField = (props: DraftInputProps) => (
  <label className="field boxed">
    <span>{props.label}</span>
    <DraftInput {...props} />
  </label>
)

interface NumberProps {
  label: string
  /** null: 고른 것들의 값이 서로 다름 */
  value: number | null
  set: (n: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
}
/** 숫자를 쓰는 칸에 넘길 값. 범위를 벗어난 숫자는 가장 가까운 값이 된다 */
function numeric({ label, value, set, min = -Infinity, max = Infinity, step = 1, unit = '' }: NumberProps) {
  const change = (text: string, by = 0) => {
    const n = clamp(round(parseFloat(text) + by * step), min, max)
    if (Number.isFinite(n) && n !== value) set(n)
  }
  return {
    label,
    value: value == null ? '' : round(value) + unit,
    apply: (text: string) => {
      endMerge()
      change(text)
    },
    step: (by: number, text: string) => change(text, by)
  }
}
export function NumberField({ reset, ...number }: NumberProps & { reset: Reset }) {
  useReset(reset)
  return <DraftField {...numeric(number)} />
}

interface PresetProps extends NumberProps {
  presets: number[]
  /** 이름 대신 보이는 아이콘 */
  Icon?: LucideIcon
  /** 목록에서 가리킨 값을 미리 보인다. 주지 않으면 set의 결과를 보인다 */
  preview?: (n: number) => void
}
/** 숫자를 쓰거나 자주 쓰는 값에서 고르는 칸 */
function PresetInput({ Icon, presets, preview, ...number }: PresetProps) {
  const { label, value, set, unit } = number
  return (
    <div className="field boxed">
      {Icon && (
        <i data-tip={label}>
          <Icon size={16} />
        </i>
      )}
      <DraftInput {...numeric(number)} />
      <Presets {...{ label, value, presets, unit, set, preview }} />
    </div>
  )
}
export function PresetField({ reset, ...props }: PresetProps & { Icon: LucideIcon; reset: Reset }) {
  useReset(reset)
  return <PresetInput {...props} />
}

interface StepperProps extends NumberProps {
  value: number
  min: number
  max: number
  reset: Reset
}
/** 하나씩 늘리고 줄이는 칸 */
export function Stepper({ reset, ...number }: StepperProps) {
  const { label, value, set, min, max } = number
  useReset(reset)
  return (
    <div className="field stepper">
      <span>{label}</span>
      <IconButton label={`${label} 줄이기`} disabled={value <= min} onClick={() => set(value - 1)}>
        <Minus size={14} />
      </IconButton>
      <DraftInput {...numeric(number)} />
      <IconButton label={`${label} 늘리기`} disabled={value >= max} onClick={() => set(value + 1)}>
        <Plus size={14} />
      </IconButton>
    </div>
  )
}

interface SliderProps extends NumberProps {
  min: number
  max: number
  presets: number[]
  reset: Reset
  /** 주면 끄는 동안에는 미리 보이기만 하고, 놓을 때 set을 부른다 */
  preview?: (n: number) => void
}
export function Slider({ reset, presets, preview, ...given }: SliderProps) {
  const pressed = useRef(false)
  const [held, setHeld] = useState<number | null>(null)
  const number = { ...given, value: held ?? given.value }
  const { label, set, min, max, step = 1 } = number
  const at = number.value ?? min
  const press = () => {
    pressed.current = true
    endMerge()
  }
  const move = (n: number) => {
    if (!preview || !pressed.current) return set(n)
    setHeld(n)
    preview(n)
  }
  const drop = () => {
    pressed.current = false
    if (held != null) {
      setHeld(null)
      set(held)
    }
    endMerge()
  }
  useReset(reset)
  return (
    <div className="field slider">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={at}
        style={{ '--filled': `${((at - min) / (max - min)) * 100}%` } as CSSProperties}
        onPointerDown={press}
        onPointerUp={drop}
        onPointerCancel={drop}
        onChange={e => move(Number(e.target.value))}
      />
      <PresetInput {...{ ...number, presets, preview }} />
    </div>
  )
}
