import type { Measure, Rect, Slide } from '../types'
import { bounds, clamp, round, union, type Size } from '../geometry'
import { ancestors, leavesOf, type Unit } from '../groups'
import { mapEls, setGroup } from './patch'

export function shift(s: Slide, us: Unit[], dx: number, dy: number): Slide {
  if (!dx && !dy) return s
  const ids = new Set(leavesOf(s, us).map(e => e.id))
  let n = mapEls(s, ids, e => ({ ...e, x: round(e.x + dx), y: round(e.y + dy) }))
  for (const g of Object.values(s.groups)) {
    if (!us.some(u => u === g.id || ancestors(s, g.id).some(a => a.id === u))) continue
    if (g.list) n = setGroup(n, g.id, { list: { ...g.list, x: round(g.list.x + dx), y: round(g.list.y + dy) } })
    if (g.cell) n = setGroup(n, g.id, { cell: { ...g.cell, x: round(g.cell.x + dx), y: round(g.cell.y + dy) } })
  }
  return n
}
/** 슬라이드 밖으로 나가지 않는 이동량 */
export function limitMove(r: Rect, dx: number, dy: number, size: Size) {
  const lim = (p: number, len: number, d: number, max: number) =>
    len <= max
      ? clamp(d, Math.min(0, -p), Math.max(0, max - p - len))
      : clamp(d, Math.min(0, max - p - len), Math.max(0, -p))
  return { dx: lim(r.x, r.w, dx, size.w), dy: lim(r.y, r.h, dy, size.h) }
}
export function moveUnits(s: Slide, us: Unit[], dx: number, dy: number, m: Measure, size: Size): Slide {
  const ls = leavesOf(s, us)
  if (!ls.length) return s
  const d = limitMove(union(ls.map(e => bounds(e, m))), dx, dy, size)
  return shift(s, us, d.dx, d.dy)
}
