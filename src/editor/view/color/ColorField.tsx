/** 지금 색을 보이는 칸. 누르면 색 고르는 창이 옆에 열린다 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { X } from 'lucide-react'
import type { Reset } from '../../actions'
import { RANGE } from '../../config'
import { clamp } from '../../model/geometry'
import { color, resolveColor, splitAlpha, withAlpha } from '../../model/theme'
import { endMerge, endTrial, tryOut } from '../../store'
import { IconButton, keepFocus } from '../fields'
import { Slider } from '../inputs'
import { useReset } from '../resets'
import { useDesign } from '../useDesign'
import { usePopup } from '../usePopup'
import { ColorPicker } from './ColorPicker'
import { colorName, THEME_SWATCHES, type SwatchGroup } from './swatches'

interface ColorFieldProps {
  label: string
  /** null: 없음, 'mixed': 고른 것들의 색이 서로 다름 */
  value: string | null
  set: (color: string | null) => void
  reset: Reset
  /** 색을 없앤 상태의 이름. 주지 않으면 없앨 수 없다 */
  none?: string
  groups?: SwatchGroup[]
  /** 다른 색을 만드는 바탕이 되어 비칠 수 없다 */
  solid?: boolean
}
export function ColorField(props: ColorFieldProps) {
  const { label, value, none, reset } = props
  const [open, setOpen] = useState(false)
  useReset(reset)
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  const mixed = value === 'mixed'
  const plain = !value || mixed
  return (
    <div ref={box}>
      <button
        type="button"
        className="field boxed"
        aria-label={label}
        aria-expanded={open}
        onMouseDown={keepFocus}
        onClick={() => setOpen(!open)}
      >
        <span>{label}</span>
        <i
          className={plain ? 'swatch none' : 'swatch'}
          style={plain ? undefined : ({ '--fill': value } as CSSProperties)}
        />
        <b>{mixed ? '여러 색' : value ? colorName(value) : none}</b>
      </button>
      {open && <ColorWindow {...props} anchor={box} close={close} />}
    </div>
  )
}

/** 칸과 창 사이, 창과 화면 가장자리 사이의 간격 */
const GAP = 28
const EDGE = 12

interface ColorWindowProps extends ColorFieldProps {
  anchor: RefObject<HTMLDivElement | null>
  close: () => void
}
function ColorWindow(props: ColorWindowProps) {
  const { label, none, groups = THEME_SWATCHES, solid, anchor, close } = props
  const { theme } = useDesign()
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ left: 0, top: 0 })
  useLayoutEffect(() => {
    const field = anchor.current!.getBoundingClientRect()
    // 나타나는 움직임에 영향을 받지 않는 크기
    const { offsetWidth: width, offsetHeight: height } = box.current!
    const onRight = field.left > innerWidth / 2
    setPlace({
      left: clamp(onRight ? field.left - width - GAP : field.right + GAP, EDGE, innerWidth - width - EDGE),
      top: clamp(field.top - GAP * 2, EDGE, innerHeight - height - EDGE)
    })
  }, [anchor])
  /** 미리 보이는 동안에는 그 전의 값과 동작을 쓴다 */
  const [before, setBefore] = useState<Pick<ColorFieldProps, 'value' | 'set'> | null>(null)
  const { value: chosen, set } = before ?? props
  const plain = !chosen || chosen === 'mixed'
  const { color: base, alpha } = splitAlpha(plain ? color('white') : chosen)
  const solidColor = resolveColor(base, theme)
  useEffect(() => endTrial, [])
  const preview = (color: string | null) => {
    setBefore({ value: chosen, set })
    tryOut(() => set(color))
  }
  const restore = () => {
    endTrial()
    setBefore(null)
  }
  const choose = (color: string | null) => {
    restore()
    endMerge()
    set(color)
    endMerge()
  }
  // 색을 바꿔도 투명도는 그대로 둔다
  const fade = (to: number) => choose(withAlpha(base, to))
  const tinted = (color: string | null) => color && withAlpha(color, alpha)
  const swatch = (color: string | null, name: string) => (
    <button
      key={color}
      type="button"
      className={color ? undefined : 'none'}
      aria-label={`${label} ${name}`}
      data-tip={name}
      aria-pressed={color === (plain ? chosen : base)}
      style={color ? { background: color } : undefined}
      onMouseDown={keepFocus}
      onMouseEnter={() => preview(tinted(color))}
      onMouseLeave={restore}
      onClick={() => choose(tinted(color))}
    />
  )
  return (
    <div className="color-window" role="dialog" aria-label={`${label} 고르기`} ref={box} style={place}>
      <header>
        <h3>{label}</h3>
        <IconButton label="닫기" onClick={close}>
          <X size={15} />
        </IconButton>
      </header>
      <ColorPicker
        value={solidColor}
        preview={color => preview(withAlpha(color, alpha))}
        set={color => choose(withAlpha(color, alpha))}
      />
      {!solid && !plain && (
        <Slider
          label="투명도"
          {...RANGE.opacity}
          value={alpha}
          reset={null}
          preview={to => preview(withAlpha(base, to))}
          set={fade}
        />
      )}
      {groups.map(({ name, colors }, i) => (
        <section key={name}>
          <h4>{name}</h4>
          <div className="swatches">
            {colors.map(c => swatch(c, colorName(c)))}
            {none && i === groups.length - 1 && swatch(null, none)}
          </div>
        </section>
      ))}
    </div>
  )
}
