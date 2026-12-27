import { MARGIN } from '../config'
import type { Rect } from './types'
import { bottom, right } from './geometry'

export interface Guide {
  axis: 'x' | 'y'
  at: number
  from: number
  to: number
}
interface Line {
  at: number
  r: Rect
}

const linesOf = (rs: Rect[], slide: Rect, axis: 'x' | 'y'): Line[] => {
  const size = axis === 'x' ? slide.w : slide.h
  const base = [0, MARGIN, size / 2, size - MARGIN, size].map(at => ({ at, r: slide }))
  return base.concat(
    rs.flatMap(r =>
      (axis === 'x' ? [r.x, r.x + r.w / 2, right(r)] : [r.y, r.y + r.h / 2, bottom(r)]).map(at => ({ at, r }))
    )
  )
}
function best(points: number[], lines: Line[], tol: number) {
  let d = Infinity
  for (const p of points) for (const l of lines) if (Math.abs(l.at - p) < Math.abs(d)) d = l.at - p
  return Math.abs(d) <= tol ? d : null
}
const guidesFor = (points: number[], lines: Line[], axis: 'x' | 'y', moved: Rect): Guide[] => {
  const out = new Map<number, Guide>()
  for (const p of points)
    for (const l of lines)
      if (Math.abs(l.at - p) < 0.05) {
        const a =
          axis === 'x' ? [moved.y, bottom(moved), l.r.y, bottom(l.r)] : [moved.x, right(moved), l.r.x, right(l.r)]
        const g = out.get(l.at)
        out.set(l.at, {
          axis,
          at: l.at,
          from: Math.min(...a, g?.from ?? Infinity),
          to: Math.max(...a, g?.to ?? -Infinity)
        })
      }
  return [...out.values()]
}
const xs = (r: Rect) => [r.x, r.x + r.w / 2, right(r)]
const ys = (r: Rect) => [r.y, r.y + r.h / 2, bottom(r)]

/** 옮길 때: 다른 요소와 슬라이드의 끝·가운데에 붙인다 */
export function snapMove(r: Rect, others: Rect[], slide: Rect, tol: number, lock: 'x' | 'y' | null) {
  const lx = linesOf(others, slide, 'x'),
    ly = linesOf(others, slide, 'y')
  const dx = lock === 'x' ? 0 : (best(xs(r), lx, tol) ?? 0)
  const dy = lock === 'y' ? 0 : (best(ys(r), ly, tol) ?? 0)
  const m = { ...r, x: r.x + dx, y: r.y + dy }
  return {
    dx,
    dy,
    guides: [
      ...(lock === 'x' ? [] : guidesFor(xs(m), lx, 'x', m)),
      ...(lock === 'y' ? [] : guidesFor(ys(m), ly, 'y', m))
    ]
  }
}

/** 크기를 바꿀 때: 끌고 있는 변만 붙인다 */
export function snapEdge(at: { x?: number; y?: number }, r: Rect, others: Rect[], slide: Rect, tol: number) {
  const lx = linesOf(others, slide, 'x'),
    ly = linesOf(others, slide, 'y')
  const dx = at.x == null ? 0 : (best([at.x], lx, tol) ?? 0)
  const dy = at.y == null ? 0 : (best([at.y], ly, tol) ?? 0)
  return {
    dx,
    dy,
    guides: [
      ...(at.x == null ? [] : guidesFor([at.x + dx], lx, 'x', r)),
      ...(at.y == null ? [] : guidesFor([at.y + dy], ly, 'y', r))
    ]
  }
}
