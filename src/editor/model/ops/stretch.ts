import type { Slide } from '../types'
import { round, type Size } from '../geometry'
import { moveBorn } from './born'
import { mapEls } from './patch'
import { shift } from './move'

/** 비율이 바뀔 때 직접 추가한 요소를 새 높이의 같은 비율 자리에 둔다. 위아래를 꽉 채운 것은 새 높이만큼 늘린다 */
export function stretch(s: Slide, from: Size, to: Size): Slide {
  const k = to.h / from.h
  const own = s.els.filter(e => !e.slot && !e.gid)
  const full = new Set(own.filter(e => e.type !== 'text' && e.y <= 0 && e.y + e.h >= from.h).map(e => e.id))
  const groups = Object.values(s.groups).filter(g => !g.gid && !g.slot)
  const units = [
    ...own.filter(e => !full.has(e.id)).map(e => ({ id: e.id, y: e.y, h: e.type === 'text' ? e.fs : e.h })),
    ...groups.map(g => {
      const ys = s.els.filter(e => e.gid === g.id || s.groups[e.gid ?? '']?.gid === g.id)
      const top = Math.min(...ys.map(e => e.y))
      return { id: g.id, y: top, h: Math.max(...ys.map(e => e.y + e.h)) - top }
    })
  ]
  const moved = units.reduce((next, u) => shift(next, [u.id], 0, round((u.y + u.h / 2) * (k - 1))), s)
  return moveBorn(
    s,
    mapEls(moved, full, e => ({ ...e, h: round(e.h * k) }))
  )
}
