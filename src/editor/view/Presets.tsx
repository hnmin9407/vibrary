/** 숫자 칸 끝에서 자주 쓰는 값의 목록을 여는 단추 */
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { endMerge } from '../store'
import { keepFocus } from './fields'
import { Options } from './Options'
import { usePopup } from './usePopup'

interface PresetsProps {
  label: string
  value: number | null
  presets: number[]
  unit?: string
  set: (n: number) => void
  /** 가리킨 값을 미리 보인다. 주지 않으면 set의 결과를 보인다 */
  preview?: (n: number) => void
}
export function Presets({ label, value, presets, unit = '', set, preview }: PresetsProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  const choose = (n: number) => {
    endMerge()
    set(n)
    endMerge()
  }
  return (
    <div className="presets" ref={box}>
      <button
        type="button"
        className="ib"
        aria-label={`${label} 고르기`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={keepFocus}
        onClick={() => setOpen(!open)}
      >
        <ChevronDown size={14} />
      </button>
      {open && (
        <Options
          label={label}
          value={value ?? 'mixed'}
          groups={[{ options: presets.map(n => ({ value: n, name: `${n}${unit}` })) }]}
          set={choose}
          preview={preview}
          close={close}
          live
        />
      )}
    </div>
  )
}
