/** 레이아웃의 글을 끄거나 항목을 줄일 때 내용과 꾸밈을 보관하고, 다시 켜거나 늘릴 때 되살린다. 자리는 레이아웃이 다시 정한다 */
import type { Field, Item } from '../content'
import type { AsideItem, El, Slide, TextEl } from '../types'
import { layoutList, slotKey } from './slots'

type Start = (id: string) => El | undefined

const PLACE = ['id', 'gid', 'slot', 'type', 'locked', 'x', 'y', 'w', 'h']
const CONTENT = ['html', 'icon', 'src', 'px', 'py', 'zoom', 'ask']
const NOT_LOOK = new Set([...PLACE, ...CONTENT])
/** 처음 모양에서 직접 바꾼 꾸밈 */
function lookOf(el: El, first: El | undefined): Partial<El> {
  const start = new Map(Object.entries(first ?? {}))
  return Object.fromEntries(
    Object.entries(el).filter(([key, value]) => !NOT_LOOK.has(key) && value !== start.get(key))
  ) as Partial<El>
}
const isField = (field: Field) => (el: El) => el.slot === field && el.type === 'text'

/** start: 요소의 처음 모양 */
export function putAside(s: Slide, field: Field, start: Start): Slide['aside'] {
  const el = s.els.find(isField(field)) as TextEl | undefined
  if (!el) return s.aside
  return { ...s.aside, [field]: { ...(lookOf(el, start(el.id)) as Partial<TextEl>), html: el.html } }
}
export function takeBack(s: Slide, field: Field): Slide {
  const { [field]: kept, ...aside } = s.aside ?? {}
  return { ...s, aside, els: s.els.map(el => (isField(field)(el) ? ({ ...el, ...kept } as El) : el)) }
}

/** items: 빠지는 항목의 내용, from: 그 첫 항목이 목록에서 몇 번째인지 */
export function putItemsAside(s: Slide, items: Item[], from: number, start: Start): AsideItem[] {
  const looks = (index: number) =>
    s.els
      .filter(el => el.slot && slotKey(s, el) === `${index}:${el.slot}`)
      .map(el => [el.slot, lookOf(el, start(el.id))] as const)
  const gone = items.map((content, i) => ({ content, looks: Object.fromEntries(looks(from + i)) }))
  return [...gone, ...(s.asideItems ?? [])]
}
/** 목록 끝에 되살린 항목에 꾸밈을 입힌다 */
export function takeItemsBack(s: Slide, kept: AsideItem[], added: number): Slide {
  const from = layoutList(s)!.list!.items.length - added
  const looks = new Map<string, Partial<El>>(
    kept.flatMap(({ looks }, i) => Object.entries(looks).map(([slot, look]) => [`${from + i}:${slot}`, look] as const))
  )
  return {
    ...s,
    asideItems: s.asideItems?.slice(kept.length),
    els: s.els.map(el => ({ ...el, ...looks.get(slotKey(s, el) ?? '') }) as El)
  }
}
