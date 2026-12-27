/** 복사, 붙여넣기, 복제, 지우기 */
import { OFFSET } from '../config'
import { union } from '../model/geometry'
import { groupOf, unitBounds, unitExists } from '../model/groups'
import { reclaimLogo } from '../model/layout'
import * as ops from '../model/ops'
import { commit, envOf, finishEdit, get, measure, size, slide } from '../store'
import { addItem, dropItems } from './list'
import { withSelection } from './target'

let clip: ops.Clip | null = null
export const canPaste = () => clip !== null

export function copySelection() {
  finishEdit()
  const { sel } = get()
  if (sel.length) clip = ops.copyUnits(slide(), sel)
}
export function pasteSelection() {
  if (!clip) return
  finishEdit()
  const s = slide()
  const pasted = ops.pasteClip(s, clip)
  // 원본이 같은 슬라이드에 있으면 겹치지 않게 조금 옮긴다
  const originals = clip.roots.filter(u => unitExists(s, u))
  if (!originals.length) return commit(ops.born(pasted.slide, pasted.units), { sel: pasted.units })
  const box = union(originals.map(u => unitBounds(s, u, measure)))
  const { dx, dy } = ops.limitMove(box, OFFSET, OFFSET, size())
  commit(ops.born(ops.shift(pasted.slide, pasted.units, dx, dy), pasted.units), { sel: pasted.units })
}
export function duplicate() {
  withSelection((s, us) => {
    // 카드 하나를 복제하면 목록에 이어서 넣는다
    const group = us.length === 1 ? groupOf(s, us[0]) : undefined
    if (group?.kind === 'item') return addItem(group.gid!, us[0])
    const copy = ops.duplicate(s, us, measure, size(), OFFSET)
    commit(copy.slide, { sel: copy.units })
  })
}
export function remove() {
  withSelection((s, us) => {
    const next = reclaimLogo(ops.removeUnits(dropItems(s, us), us, size()), envOf(get().doc, s))
    commit(next, { sel: get().sel.filter(u => !us.includes(u)) })
  })
}
