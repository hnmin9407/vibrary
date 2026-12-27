/** 카드 목록. 레이아웃의 목록은 레이아웃이 다시 배치하고, 직접 넣은 목록은 칸만 다시 나눈다 */
import type { Item, ItemField } from '../model/content'
import type { Slide } from '../model/types'
import { type Unit } from '../model/groups'
import { contentOf, layoutList, layoutOf, putItemsAside, takeItemsBack } from '../model/layout'
import * as ops from '../model/ops'
import { commit, finishEdit, initial, reflow, size, slide, toast } from '../store'

const isLayoutList = (s: Slide, list: Unit) => layoutList(s)?.id === list
/** 새 항목. 다른 항목이 모두 비워 둔 자리는 함께 비운다 */
function freshItem(items: Item[]): Item {
  const fields = Object.keys(items[0] ?? {}) as ItemField[]
  return Object.fromEntries(fields.filter(f => items.every(item => item[f] === '')).map(f => [f, '']))
}
/** order: 새 순서의 각 항목이 원래 몇 번째였는지. 새 항목은 -1이고, 내용은 added에서 차례로 가져온다 */
function reorderItems(s: Slide, order: number[], added: Item[] = []) {
  const content = contentOf(s)
  const items = content.items ?? []
  const shown = layoutList(s)!.list!.items.length
  const fresh = freshItem(items.slice(0, shown))
  const given = added.values()
  // 항목을 줄이면 자리가 없어 가려 둔 항목이 대신 나타나지 않게 한다
  const hidden = order.length < shown ? [] : items.slice(shown)
  const next = [...order.map(i => (i < 0 ? { ...fresh, ...given.next().value } : items[i])), ...hidden]
  return reflow(s, s, { content: { ...content, items: next }, order })
}
const indexes = (s: Slide) => layoutList(s)!.list!.items.map((_, i) => i)
/** 끝에 항목을 더한다. 줄일 때 빠진 항목이 있으면 그것부터 되살린다 */
function growItems(s: Slide, by: number) {
  const kept = s.asideItems?.slice(0, by) ?? []
  const order = [...indexes(s), ...Array<number>(by).fill(-1)]
  const next = reorderItems(
    s,
    order,
    kept.map(item => item.content)
  )
  return takeItemsBack(next, kept, by)
}
function shrinkItems(s: Slide, count: number) {
  const gone = contentOf(s).items!.slice(count)
  const asideItems = putItemsAside(s, gone, count, id => initial(s).els.get(id))
  return { ...reorderItems(s, indexes(s).slice(0, count)), asideItems }
}

/** copy: 이 카드와 같은 내용으로 넣는다 */
export function addItem(list: Unit, copy?: Unit) {
  finishEdit()
  const s = slide()
  if (!isLayoutList(s, list)) {
    const added = ops.addItem(s, list, size())
    return added ? commit(added.slide, { sel: [added.item] }) : toast('자리 부족')
  }
  const { items } = s.groups[list].list!
  if (items.length >= layoutOf(s.layout.id).items!.max) return toast('자리 부족')
  const from = copy ? items.indexOf(copy) : -1
  const next = from < 0 ? growItems(s, 1) : reorderItems(s, [...indexes(s), -1], [contentOf(s).items![from]])
  commit(next, { sel: [next.groups[list].list!.items.at(-1)!] })
}
/** 레이아웃의 항목을 뒤에서부터 넣거나 뺀다 */
export function setItemCount(count: number) {
  finishEdit()
  const s = slide()
  const by = count - indexes(s).length
  commit(by > 0 ? growItems(s, by) : shrinkItems(s, count))
}
/** by: 뒤로 옮길 칸 수. 앞으로 옮기면 음수 */
export function moveItem(item: Unit, by: number) {
  finishEdit()
  const s = slide()
  const list = s.groups[item].gid!
  if (!isLayoutList(s, list)) return commit(ops.moveItem(s, item, by, size()))
  const order = indexes(s)
  const from = s.groups[list].list!.items.indexOf(item)
  const to = from + by
  if (to < 0 || to >= order.length) return
  commit(reorderItems(s, order.toSpliced(from, 1).toSpliced(to, 0, from)))
}
/** 고른 것 가운데 레이아웃의 카드를 빼고 남은 카드를 다시 배치한다 */
export function dropItems(s: Slide, us: Unit[]): Slide {
  const list = layoutList(s)
  if (!list) return s
  const { items } = list.list!
  const order = indexes(s).filter(i => !us.includes(items[i]))
  // 모두 지우면 목록째 지운다
  return order.length === items.length || !order.length ? s : reorderItems(s, order)
}
export function removeItem(item: Unit) {
  finishEdit()
  const s = slide()
  const list = s.groups[item].gid!
  const next = ops.removeUnits(dropItems(s, [item]), [item], size())
  commit(next, { sel: next.groups[list] ? [list] : [] })
}
export function setList(list: Unit, change: { cols?: number; gap?: number }) {
  finishEdit()
  const s = slide()
  const key = change.gap === undefined ? undefined : 'gap'
  if (isLayoutList(s, list)) return commit(reflow(s, s, { layout: { ...s.layout, ...change } }), { key })
  const next = ops.setList(s, list, change, size())
  const { items, cols } = next.groups[list].list!
  if (!ops.listFits(next, list, items.length, cols, size())) return toast('자리 부족')
  commit(next, { key })
}
