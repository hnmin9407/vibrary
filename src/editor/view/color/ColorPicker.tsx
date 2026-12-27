/** 색을 눌러 고르는 판과 색상 띠, 색 값 칸 */
import { useRef, useState } from 'react'
import { Pipette } from 'lucide-react'
import { fromHsv, toHsv, type Hsv } from '../../model/theme'
import { IconButton } from '../fields'
import { DraftField } from '../inputs'
import { Pad } from './Pad'

interface EyeDropperWindow {
  EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
}
const { EyeDropper } = window as EyeDropperWindow
/** 색상 띠의 오른쪽 끝(360도)은 왼쪽 끝과 같은 색이라 바로 앞에서 멈춘다 */
const HUE_MAX = 359.9
const HEX = /^#?([0-9a-f]{6})$/i

interface ColorPickerProps {
  /** #rrggbb */
  value: string
  /** 끄는 동안의 색 */
  preview: (color: string) => void
  /** 다 고른 색 */
  set: (color: string) => void
}
export function ColorPicker({ value, preview, set }: ColorPickerProps) {
  /** 회색과 검정에서도 고르던 색상을 잃지 않도록 좌표째 기억한다 */
  const [picked, setPicked] = useState(() => toHsv(value))
  const [dragging, setDragging] = useState(false)
  const latest = useRef(picked)
  const now = dragging || fromHsv(picked) === value ? picked : toHsv(value)
  const move = (patch: Partial<Hsv>) => {
    latest.current = { ...now, ...patch }
    setDragging(true)
    setPicked(latest.current)
    preview(fromHsv(latest.current))
  }
  const drop = () => {
    setDragging(false)
    set(fromHsv(latest.current))
  }
  const pickFromScreen = () =>
    new EyeDropper!().open().then(
      ({ sRGBHex }) => set(sRGBHex),
      () => {}
    )
  return (
    <>
      <Pad
        className="shades"
        x={now.s}
        y={1 - now.v}
        background={`linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, hsl(${now.h} 100% 50%))`}
        move={(x, y) => move({ s: x, v: 1 - y })}
        drop={drop}
      />
      <Pad
        className="hues hit"
        x={now.h / 360}
        y={0.5}
        move={x => move({ h: Math.min(HUE_MAX, x * 360) })}
        drop={drop}
      />
      <div className="hex">
        {EyeDropper && (
          <IconButton label="화면에서 가져오기" onClick={pickFromScreen}>
            <Pipette size={16} />
          </IconButton>
        )}
        <DraftField
          label="HEX"
          value={fromHsv(now).toUpperCase()}
          apply={text => {
            const code = HEX.exec(text.trim())?.[1]
            if (code) set(`#${code.toLowerCase()}`)
          }}
        />
      </div>
    </>
  )
}
