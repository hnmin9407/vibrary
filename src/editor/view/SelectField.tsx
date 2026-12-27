/** 목록에서 하나를 고르는 칸. 목록은 앱의 메뉴와 같은 모양으로 칸 아래에 열린다 */
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Reset } from '../actions'
import { keepFocus } from './fields'
import { Options, type OptionsProps } from './Options'
import { useReset } from './resets'
import { usePopup } from './usePopup'

interface SelectFieldProps<T> extends Omit<OptionsProps<T>, 'close'> {
  /** 고른 것들의 값이 서로 다를 때 보이는 말 */
  mixed?: string
  /** 칸의 글을 그릴 글꼴 */
  fontFamily?: string
  reset: Reset
}
export function SelectField<T extends string | number>(props: SelectFieldProps<T>) {
  const { label, value, mixed, fontFamily, groups, reset } = props
  const [open, setOpen] = useState(false)
  useReset(reset)
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  const chosen = groups.flatMap(g => g.options).find(o => o.value === value)
  return (
    <div className="select" ref={box}>
      <button
        type="button"
        role="combobox"
        className="field boxed"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        value={value}
        onMouseDown={keepFocus}
        onClick={() => setOpen(!open)}
        onKeyDown={e => {
          if (open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
      >
        <span>{label}</span>
        <b style={{ fontFamily }}>{value === 'mixed' ? mixed : (chosen?.name ?? value)}</b>
        <ChevronDown size={14} />
      </button>
      {open && <Options {...props} close={close} />}
    </div>
  )
}
