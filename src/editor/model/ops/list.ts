/** 간격이 자동으로 맞춰지는 목록 */
import { LIST_BOTTOM } from '../../config'
import type { Rect, Slide } from '../types'
import { clamp, round, type Size } from '../geometry'
import { leaves } from '../groups'
import { cloneUnits } from './copy'
import { mapEls, setGroup } from './patch'

export function setCell(s: Slide, item: string, to: Rect): Slide {
  const c = s.groups[item].cell
  if (!c) return s
  const dw = to.w - c.w
  const n = mapEls(s, new Set(leaves(s, item).map(e => e.id)), e => {
    if (e.type === 'shape' && e.role === 'bg') return { ...e, ...to }
    const p = { ...e, x: round(e.x + to.x - c.x), y: round(e.y + to.y - c.y) }
    if (p.type === 'text' && !p.hug) p.w = Math.max(p.fs * 2, round(p.w + dw))
    return p
  })
  return setGroup(n, item, { cell: to })
}
export function relayout(s: Slide, id: string, size: Size): Slide {
  const l = s.groups[id].list!
  if (!l.items.length) return s
  const rows = Math.ceil(l.items.length / l.cols),
    cw = (l.w - l.gap * (l.cols - 1)) / l.cols
  const ch = clamp((size.h - LIST_BOTTOM - l.y - l.gap * (rows - 1)) / rows, l.minH, l.cellH)
  return l.items.reduce(
    (n, it, i) =>
      setCell(n, it, {
        x: round(l.x + (i % l.cols) * (cw + l.gap)),
        y: round(l.y + Math.floor(i / l.cols) * (ch + l.gap)),
        w: round(cw),
        h: round(ch)
      }),
    s
  )
}
export function listFits(s: Slide, id: string, count: number, cols: number, size: Size) {
  const l = s.groups[id].list!,
    rows = Math.ceil(count / cols)
  return l.y + rows * l.minH + (rows - 1) * l.gap <= size.h - LIST_BOTTOM + 0.5
}
/** 항목 추가. 자리가 없으면 null */
export function addItem(s: Slide, id: string, size: Size): { slide: Slide; item: string } | null {
  const l = s.groups[id].list!
  if (!listFits(s, id, l.items.length + 1, l.cols, size)) return null
  const c = cloneUnits(s, [l.items[l.items.length - 1]])
  let n = c.slide
  const item = c.units[0]
  n = setGroup(n, item, { kind: 'item', gid: id })
  n = setGroup(n, id, { list: { ...l, items: [...l.items, item] } })
  return { slide: relayout(n, id, size), item }
}
export const setList = (s: Slide, id: string, p: { cols?: number; gap?: number }, size: Size) =>
  relayout(setGroup(s, id, { list: { ...s.groups[id].list!, ...p } }), id, size)
/** by: 뒤로 옮길 칸 수. 앞으로 옮기면 음수 */
export function moveItem(s: Slide, item: string, by: number, size: Size): Slide {
  const id = s.groups[item].gid!,
    l = s.groups[id].list!,
    i = l.items.indexOf(item),
    j = i + by
  if (j < 0 || j >= l.items.length) return s
  const items = l.items.toSpliced(i, 1).toSpliced(j, 0, item)
  return relayout(setGroup(s, id, { list: { ...l, items } }), id, size)
}
