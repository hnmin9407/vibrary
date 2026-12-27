import type { Rect, Slide } from '../types'
import { round, type Size } from '../geometry'
import { ancestors, elOf, leavesOf, type Unit } from '../groups'
import { relayout, setCell } from './list'
import { mapEls, patchEl, setGroup } from './patch'

export function scaleUnits(s: Slide, us: Unit[], from: Rect, to: Rect, size: Size): Slide {
  if (us.length === 1) {
    const g = s.groups[us[0]],
      e = elOf(s, us[0])
    if (g?.list && !g.list.free) {
      const rows = Math.ceil(g.list.items.length / g.list.cols)
      return relayout(
        setGroup(s, g.id, {
          list: {
            ...g.list,
            x: to.x,
            y: to.y,
            w: to.w,
            cellH: Math.max(g.list.minH, (to.h - g.list.gap * (rows - 1)) / rows)
          }
        }),
        g.id,
        size
      )
    }
    if (g?.kind === 'item') return setCell(s, g.id, to)
    // 글자 양옆 손잡이: 글자 크기는 두고 줄바꿈 폭만 바꾼다
    if (e?.type === 'text' && Math.abs(to.h - from.h) < 0.01)
      return patchEl(s, e.id, { hug: false, x: to.x, w: Math.max(e.fs, Math.ceil(to.w) + 1) })
  }
  const kx = from.w ? to.w / from.w : 1,
    ky = from.h ? to.h / from.h : 1,
    k = Math.min(kx, ky)
  const ids = new Set(leavesOf(s, us).map(e => e.id))
  const fx = (x: number) => round(to.x + (x - from.x) * kx),
    fy = (y: number) => round(to.y + (y - from.y) * ky)
  let n = mapEls(s, ids, e => {
    const p = { ...e, x: fx(e.x), y: fy(e.y), w: round(e.w * kx), h: round(e.h * ky) }
    if (p.type === 'text') {
      p.fs = Math.max(8, round(p.fs * k))
      p.ls = round(p.ls * k)
    }
    return p
  })
  for (const g of Object.values(s.groups))
    if (us.some(u => ancestors(s, g.id).some(a => a.id === u))) {
      if (g.list)
        n = setGroup(n, g.id, {
          list: {
            ...g.list,
            x: fx(g.list.x),
            y: fy(g.list.y),
            w: g.list.w * kx,
            cellH: g.list.cellH * ky,
            minH: g.list.minH * ky,
            gap: g.list.gap * k
          }
        })
      if (g.cell)
        n = setGroup(n, g.id, { cell: { x: fx(g.cell.x), y: fy(g.cell.y), w: g.cell.w * kx, h: g.cell.h * ky } })
    }
  return n
}
