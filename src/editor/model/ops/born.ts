/** 직접 넣은 것의 처음 값. 되돌리기에 쓴다 */
import type { El, Slide } from '../types'
import { round } from '../geometry'
import { isWithin, itemOf, leavesOf, type Unit } from '../groups'
import { mapEls } from './patch'

/** 모양이 아닌 것 */
const NOT_LOOK = new Set(['id', 'gid', 'slot', 'name', 'html', 'src', 'locked', 'hidden', 'made'])
const isStretched = (el: El) => el.type === 'text' && !el.hug

/** 지금 모양을 처음 값으로 삼는다. 넣거나 붙여 넣은 직후에 부른다. 카드 안의 자리는 카드에서 잰 거리로 적는다 */
export function born(s: Slide, us: Unit[]): Slide {
  const ids = new Set(leavesOf(s, us).map(e => e.id))
  const next = mapEls(s, ids, el => {
    const look = Object.fromEntries(Object.entries(el).filter(([key]) => !NOT_LOOK.has(key)))
    const cell = itemOf(s, el.id)?.cell
    const inCell = cell && {
      x: round(el.x - cell.x),
      y: round(el.y - cell.y),
      w: isStretched(el) ? round(el.w - cell.w) : el.w
    }
    return { ...el, made: { ...look, ...inCell } }
  })
  const groups = Object.entries(s.groups).map(([id, g]) => {
    if (!g.list || !us.some(u => isWithin(s, id, u))) return [id, g]
    const { x, y, w, cellH, cols, gap } = g.list
    return [id, { ...g, list: { ...g.list, made: { x, y, w, cellH, cols, gap } } }]
  })
  return { ...next, groups: Object.fromEntries(groups) }
}
/** 직접 넣은 것 모두의 지금 모양을 처음 값으로 삼는다 */
export const bornAll = (s: Slide) =>
  born(
    s,
    [...s.els, ...Object.values(s.groups)].filter(u => !u.slot).map(u => u.id)
  )
/** 처음 값으로 되살린 자리 */
export function bornAt(s: Slide, el: El): Partial<El> {
  const { made } = el
  const cell = itemOf(s, el.id)?.cell
  if (made?.x === undefined) return { ...made, x: el.x, y: el.y, w: el.w, h: el.h }
  if (!cell) return made
  if (el.type === 'shape' && el.role === 'bg') return { ...made, ...cell }
  const at = { ...made, x: round(cell.x + made.x), y: round(cell.y + made.y!) }
  return isStretched(el) ? { ...at, w: round(cell.w + made.w!) } : at
}
/** 비율이 바뀌는 등 사용자가 옮기지 않았는데 자리가 바뀌면 처음 자리도 함께 옮긴다 */
export function moveBorn(before: Slide, after: Slide): Slide {
  const old = new Map(before.els.map(e => [e.id, e]))
  const els = after.els.map(el => {
    const from = old.get(el.id)
    if (el.made?.y === undefined || !from || itemOf(after, el.id)) return el
    return { ...el, made: { ...el.made, y: el.made.y + el.y - from.y, h: el.made.h! + el.h - from.h } }
  })
  const groups = Object.entries(after.groups).map(([id, g]) => {
    const made = g.list?.made
    if (!made) return [id, g]
    return [id, { ...g, list: { ...g.list!, made: { ...made, y: made.y + g.list!.y - before.groups[id].list!.y } } }]
  })
  return { ...after, els, groups: Object.fromEntries(groups) }
}
