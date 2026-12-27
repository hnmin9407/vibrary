/** 앞뒤 순서, 맞춤, 간격 */
import type { Measure, Slide } from '../types'
import { bottom, clamp, right, union, type Size } from '../geometry'
import { leavesOf, unitBounds, type Unit } from '../groups'
import { shift } from './move'

export type OrderTo = 'front' | 'back' | 'up' | 'down'
export function reorder(s: Slide, us: Unit[], to: OrderTo): Slide {
  const mine = new Set(leavesOf(s, us).map(e => e.id))
  const sel = s.els.filter(e => mine.has(e.id)),
    rest = s.els.filter(e => !mine.has(e.id))
  if (!sel.length) return s
  let at: number
  if (to === 'front') at = rest.length
  else if (to === 'back') at = 0
  else {
    const i = to === 'up' ? Math.max(...sel.map(e => s.els.indexOf(e))) : Math.min(...sel.map(e => s.els.indexOf(e)))
    at = s.els.slice(0, i).filter(e => !mine.has(e.id)).length + (to === 'up' ? 1 : -1)
  }
  at = clamp(at, 0, rest.length)
  return { ...s, els: [...rest.slice(0, at), ...sel, ...rest.slice(at)] }
}

/** 앞뒤 순서에서 target 바로 앞(front)이나 뒤(back)로 옮긴다 */
export function placeBeside(s: Slide, us: Unit[], target: Unit, side: 'front' | 'back'): Slide {
  const mine = new Set(leavesOf(s, us))
  const marks = leavesOf(s, [target])
  if (!mine.size || marks.some(e => mine.has(e))) return s
  const rest = s.els.filter(e => !mine.has(e))
  const at = side === 'front' ? rest.indexOf(marks.at(-1)!) + 1 : rest.indexOf(marks[0])
  const els = rest.toSpliced(at, 0, ...mine)
  return els.every((e, i) => e === s.els[i]) ? s : { ...s, els }
}

export type AlignTo = 'left' | 'cx' | 'right' | 'top' | 'cy' | 'bottom'
/** 하나면 슬라이드 기준, 여러 개면 선택한 것끼리 */
export function alignUnits(s: Slide, us: Unit[], a: AlignTo, m: Measure, size: Size): Slide {
  const bs = us.map(u => unitBounds(s, u, m)),
    box = us.length > 1 ? union(bs) : { x: 0, y: 0, ...size }
  return us.reduce((n, u, i) => {
    const b = bs[i]
    const dx =
      a === 'left'
        ? box.x - b.x
        : a === 'cx'
          ? box.x + (box.w - b.w) / 2 - b.x
          : a === 'right'
            ? right(box) - right(b)
            : 0
    const dy =
      a === 'top'
        ? box.y - b.y
        : a === 'cy'
          ? box.y + (box.h - b.h) / 2 - b.y
          : a === 'bottom'
            ? bottom(box) - bottom(b)
            : 0
    return shift(n, [u], dx, dy)
  }, s)
}
export function distribute(s: Slide, us: Unit[], axis: 'x' | 'y', m: Measure): Slide {
  if (us.length < 3) return s
  const k = axis === 'x' ? 'w' : 'h'
  const it = us.map(u => ({ u, b: unitBounds(s, u, m) })).toSorted((p, q) => p.b[axis] - q.b[axis])
  const box = union(it.map(i => i.b)),
    gap = (box[k] - it.reduce((t, i) => t + i.b[k], 0)) / (it.length - 1)
  let at = box[axis]
  return it.reduce((n, i) => {
    const d = at - i.b[axis]
    at += i.b[k] + gap
    return shift(n, [i.u], axis === 'x' ? d : 0, axis === 'y' ? d : 0)
  }, s)
}
