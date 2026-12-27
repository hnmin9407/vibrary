/** 동작의 대상 고르기. 잠긴 것은 옮기거나 지우지 않는다 */
import type { Slide } from '../model/types'
import { leaves, type Unit } from '../model/groups'
import { finishEdit, get, slide, toast } from '../store'

/** 잠긴 것이 하나라도 들어 있으면 묶음째 옮기지 않는다 */
export function unitLocked(s: Slide, u: Unit) {
  const els = leaves(s, u)
  return els.some(e => e.locked) || els.every(e => e.hidden)
}
export const movable = (s: Slide, us: Unit[]) => us.filter(u => !unitLocked(s, u))

/** 선택한 것 가운데 바꿀 수 있는 것으로 실행한다 */
export function withSelection(run: (s: Slide, units: Unit[]) => void, atLeast = 1) {
  finishEdit()
  const { sel } = get()
  const units = movable(slide(), sel)
  if (sel.length && !units.length) return toast('잠긴 요소')
  if (units.length >= atLeast) run(slide(), units)
}
