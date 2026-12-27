/** 눌러 끌어 값을 고르는 판이나 띠 */
import type { PointerEvent } from 'react'
import { clamp } from '../../model/geometry'
import { keepFocus } from '../fields'

interface PadProps {
  className: string
  /** 손잡이 자리(0~1) */
  x: number
  y: number
  background?: string
  move: (x: number, y: number) => void
  drop: () => void
}
export function Pad({ className, x, y, background, move, drop }: PadProps) {
  const at = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    move(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1))
  }
  return (
    <div
      className={className}
      style={{ background }}
      onMouseDown={keepFocus}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId)
        at(e)
      }}
      onPointerMove={e => e.currentTarget.hasPointerCapture(e.pointerId) && at(e)}
      onLostPointerCapture={drop}
    >
      <i style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
    </div>
  )
}
