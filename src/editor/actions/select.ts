import type { Slide } from '../model/types'
import { ancestors, elOf, groupOf, leavesOf, normalize, type Unit } from '../model/groups'
import { get, select, slide } from '../store'

/** 모든 카드가 골라졌으면 목록 하나로 바꾼다 */
export function collapse(s: Slide, us: Unit[]): Unit[] {
  return Object.values(s.groups).reduce(
    (out, { id, list }) => {
      if (!list?.items.every(i => out.includes(i))) return out
      return [...out.filter(u => !list.items.includes(u)), id]
    },
    normalize(s, us)
  )
}
export function selectAll() {
  const s = slide()
  select(s.els.filter(e => !e.hidden).map(e => ancestors(s, e.id).at(-1)?.id ?? e.id))
}
/** 한 단계 바깥을 고른다. 더 없으면 선택을 푼다 */
export function selectParent() {
  const s = slide()
  const { sel } = get()
  const parent = sel.length === 1 ? (elOf(s, sel[0]) ?? groupOf(s, sel[0]))?.gid : null
  select(parent ? [parent] : [], true)
}
/** 앞뒤 순서로 다음 요소를 고른다 */
export function selectNext(dir: 1 | -1) {
  const s = slide()
  const list = s.els.filter(e => !e.hidden)
  if (!list.length) return
  const last = leavesOf(s, get().sel).at(-1)
  const none = dir > 0 ? -1 : 0
  const from = last ? list.indexOf(last) : none
  select([list[(from + dir + list.length) % list.length].id], true)
}
