import type { Slide } from '../types'
import type { Size } from '../geometry'
import { leavesOf, type Unit } from '../groups'
import { relayout } from './list'
import { setGroup } from './patch'

function prune(s: Slide): Slide {
  const groups = { ...s.groups }
  for (let again = true; again;) {
    again = false
    for (const g of Object.values(groups)) {
      if (s.els.some(e => e.gid === g.id) || Object.values(groups).some(c => c.gid === g.id)) continue
      delete groups[g.id]
      again = true
    }
  }
  return { ...s, groups }
}
export function removeUnits(s: Slide, us: Unit[], size: Size): Slide {
  const dead = new Set(leavesOf(s, us).map(e => e.id))
  let n = prune({ ...s, els: s.els.filter(e => !dead.has(e.id)) })
  for (const g of Object.values(n.groups))
    if (g.list) {
      const items = g.list.items.filter(i => n.groups[i])
      if (items.length !== g.list.items.length)
        n = relayout(setGroup(n, g.id, { list: { ...g.list, items } }), g.id, size)
    }
  return n
}
