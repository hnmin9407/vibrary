/** 누른 자리에서 무엇을 고를지 정한다 */
import type { El, Slide } from '../../model/types'
import { hit } from '../../model/geometry'
import type { Handle } from '../../model/geometry'
import { ancestors, elOf, isWithin, keepsRatio, pickOrder, type Unit } from '../../model/groups'
import { get, measure } from '../../store'

export interface Point {
  x: number
  y: number
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** 그 자리에 있는 요소들. 앞에 보이는 것부터 */
export const hitsAt = (s: Slide, p: Point, slop: number): El[] =>
  s.els.toReversed().filter(e => !e.hidden && hit(e, p.x, p.y, measure, slop))

/** 두 번 누르면 그 자리에서 고치는 것 */
export const isEditable = (el?: El) => el?.type === 'text' || (el?.type === 'image' && !el.logo)
/** 뒤에 놓인 사진을 가리는 것. 글, 로고, 아이콘, 선 사이로는 사진이 보인다 */
const covers = (el: El) => (el.type === 'image' && !el.logo) || (el.type === 'shape' && !!el.fill)
/** 누른 자리에 보이는 사진. 그 위에 글이나 로고가 있어도 찾는다 */
export function photoIn(els: El[]): El | undefined {
  const el = els.find(covers)
  return el?.type === 'image' && el.src ? el : undefined
}

/** 같은 자리를 다시 누를 때 차례로 고를 후보. 카드와 목록은 맨 뒤에 온다 */
export function candidates(s: Slide, els: El[]): Unit[] {
  const direct = els.flatMap(e => pickOrder(s, e))
  const wider = els.flatMap(e =>
    ancestors(s, e.id)
      .filter(g => g.kind !== 'bundle')
      .map(g => g.id)
  )
  return [...new Set([...direct, ...wider])]
}

/** 누른 것이 이미 선택에 들어 있어 선택을 그대로 둘지 */
export function isSelected(s: Slide, els: El[], hits: Unit[]) {
  const { sel, deep } = get()
  return sel.some(u => u === hits[0] || isWithin(s, els[0].id, u)) || (deep && hits.some(h => sel.includes(h)))
}

const CORNERS: Handle[] = ['nw', 'ne', 'se', 'sw']
/** 선택한 것에 보일 크기 손잡이 */
export function handlesFor(s: Slide, us: Unit[]): Handle[] {
  if (us.length === 1 && elOf(s, us[0])?.type === 'text') return [...CORNERS, 'e', 'w']
  return keepsRatio(s, us) ? CORNERS : [...CORNERS, 'n', 'e', 's', 'w']
}
