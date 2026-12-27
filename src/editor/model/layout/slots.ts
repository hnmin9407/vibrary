/** 슬라이드의 요소와 레이아웃의 자리를 잇는다 */
import type { Content } from '../content'
import type { El, Slide } from '../types'
import { ancestors } from '../groups'
import type { Layout } from './types'

/** 목록 안의 자리 이름 앞에 붙는다 */
export const ITEM = 'item.'
/** 오해와 진실의 O·X 표시 자리 */
export const ITEM_MARK = 'item.mark'
export const ITEM_TITLE = 'item.title'
export const LIST_SLOT = 'items'
export const LOGO_SLOT = 'logo'

export const layoutList = (s: Slide) => Object.values(s.groups).find(g => g.slot === LIST_SLOT)

/** 슬라이드 안에서 자리를 가리키는 이름. 직접 추가한 요소는 null */
export function slotKey(s: Slide, el: El): string | null {
  if (!el.slot?.startsWith(ITEM)) return el.slot ?? null
  const item = ancestors(s, el.id).find(g => g.kind === 'item')
  const index = item ? (layoutList(s)?.list!.items.indexOf(item.id) ?? -1) : -1
  return index < 0 ? null : `${index}:${el.slot}`
}

function valueOf(el: El) {
  if (el.type === 'text') return el.html
  if (el.type === 'icon') return el.icon
  return el.type === 'image' ? { src: el.src, px: el.px, py: el.py, zoom: el.zoom, ask: el.ask } : undefined
}
/** 화면에 보이는 요소에서 내용을 읽는다. 지운 글은 빈 값이 되고, 이 레이아웃에 없는 내용은 보관한 것을 쓴다 */
export function readContent(s: Slide, layout: Layout): Content {
  const seen = new Map(s.els.map(e => [slotKey(s, e), valueOf(e)]))
  const read = (fields: string[], at = '') =>
    Object.fromEntries(fields.map(f => [f, seen.get(at + f) ?? (f.startsWith('photo') ? undefined : '')]))
  const content: Content = { ...s.spare, ...read(layout.fields) }
  const list = layoutList(s)?.list
  if (layout.items) {
    const { fields, max } = layout.items
    const shown = (list?.items ?? []).map((_, i) => ({ ...s.spare.items?.[i], ...read(fields, `${i}:${ITEM}`) }))
    content.items = [...shown, ...(s.spare.items?.slice(max) ?? [])]
  }
  return content
}
