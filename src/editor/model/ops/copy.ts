import type { El, Group, Measure, Slide } from '../types'
import { union, type Size } from '../geometry'
import { ancestors, leavesOf, unitBounds, type Unit } from '../groups'
import { uid } from '../uid'
import { born } from './born'
import { limitMove, shift } from './move'

export interface Clip {
  els: El[]
  groups: Group[]
  roots: Unit[]
}
export function copyUnits(s: Slide, us: Unit[]): Clip {
  return {
    els: leavesOf(s, us),
    groups: Object.values(s.groups).filter(g => us.some(u => u === g.id || ancestors(s, g.id).some(a => a.id === u))),
    roots: us
  }
}
/** 붙여 넣은 것은 새 요소라 레이아웃의 자리를 갖지 않는다 */
export function pasteClip(s: Slide, c: Clip): { slide: Slide; units: Unit[] } {
  const ids = new Map<string, string>()
  c.els.forEach(e => ids.set(e.id, uid()))
  c.groups.forEach(g => ids.set(g.id, uid('g')))
  const to = (id: string | null) => (id && ids.get(id)) || null
  const groups = { ...s.groups }
  for (const g of c.groups) {
    const root = c.roots.includes(g.id)
    groups[ids.get(g.id)!] = {
      ...g,
      id: ids.get(g.id)!,
      slot: undefined,
      gid: to(g.gid),
      // 목록에서 카드만 복사해 오면 독립된 묶음이 된다
      kind: root && g.kind === 'item' ? 'bundle' : g.kind,
      ...(g.list ? { list: { ...g.list, items: g.list.items.map(i => ids.get(i)!) } } : {})
    }
  }
  return {
    slide: {
      ...s,
      els: [
        ...s.els,
        ...c.els.map(e => ({
          ...e,
          id: ids.get(e.id)!,
          gid: to(e.gid),
          slot: undefined,
          locked: false
        }))
      ],
      groups
    },
    units: c.roots.map(r => ids.get(r)!)
  }
}
export const cloneUnits = (s: Slide, us: Unit[]) => pasteClip(s, copyUnits(s, us))
export function duplicate(s: Slide, us: Unit[], m: Measure, size: Size, offset: number) {
  const c = cloneUnits(s, us)
  // 복제본은 아직 화면에 없으니 원본의 크기로 이동 범위를 정한다
  const d = limitMove(union(us.map(u => unitBounds(s, u, m))), offset, offset, size)
  return { slide: born(shift(c.slide, c.units, d.dx, d.dy), c.units), units: c.units }
}
