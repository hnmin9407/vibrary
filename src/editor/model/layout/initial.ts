/** 되돌리기에 쓰는 처음 값. 레이아웃이 놓은 것은 레이아웃이 정한 값, 직접 넣은 것은 넣을 때의 값 */
import { PHOTO_CENTER } from '../../config'
import { CARD_LIST_GAP, freshEl } from '../create'
import type { El, ListLayout, Measure, Rect, Slide } from '../types'
import { anchor, bounds, union } from '../geometry'
import { leavesOf, type Unit } from '../groups'
import { bornAt, relayout, setGroup } from '../ops'
import { build, contentOf } from './build'
import type { Env } from './builder'
import { defaultRef } from './layouts'
import { layoutList, slotKey } from './slots'

export interface Initial extends Pick<Slide, 'bg' | 'bgTo'> {
  /** 지금 있는 요소의 id로 찾는다 */
  els: Map<string, El>
  lists: Map<string, ListLayout>
}

/** 직접 넣은 목록을 지금의 칸 수와 간격으로 처음 자리에 둔 모습 */
function rehome(s: Slide, env: Env): Slide {
  return Object.values(s.groups).reduce((next, { id, list }) => {
    if (!list?.made) return next
    const { x, y, w, cellH } = list.made
    return relayout(setGroup(next, id, { list: { ...list, x, y, w, cellH } }), id, env.size)
  }, s)
}

const madeIcon = (el: El) => el.made?.icon as string | undefined

export function initialSlide(s: Slide, env: Env): Initial {
  const content = contentOf(s)
  const built: Slide = { ...s, ...build(s.layout, content, env) }
  const placed = new Map(built.els.map(e => [slotKey(built, e), e]))
  const unsized: Slide = { ...s, ...build({ ...s.layout, photo: undefined }, content, env) }
  const sizes = new Map(unsized.els.map(e => [slotKey(unsized, e), { w: e.w, h: e.h }]))
  const homes = rehome(s, env)
  const initialEl = (el: El): El => {
    const key = slotKey(s, el)
    const start = key ? placed.get(key) : undefined
    if (!key || start?.type !== el.type) return { ...freshEl(el), ...bornAt(homes, el), id: el.id } as El
    // 사진의 위치와 크기, 아이콘은 내용에 들어 있어 지금 값이 그대로 나온다
    if (start.type === 'image')
      return { ...start, ...sizes.get(key), px: PHOTO_CENTER, py: PHOTO_CENTER, zoom: undefined }
    return start.type === 'icon' ? { ...start, icon: madeIcon(el) ?? start.icon } : start
  }
  const listOf = ({ id, list }: { id: string; list?: ListLayout }) => {
    if (layoutList(s)?.id !== id) return { ...list!, gap: CARD_LIST_GAP, ...list!.made }
    return layoutList({ ...s, ...build(defaultRef(s.layout.id), content, env) })!.list!
  }
  return {
    bg: built.bg,
    bgTo: built.bgTo,
    els: new Map(s.els.map(e => [e.id, initialEl(e)])),
    lists: new Map(
      Object.values(s.groups)
        .filter(g => g.list)
        .map(g => [g.id, listOf(g)])
    )
  }
}

/** 고른 것이 처음에 있던 자리와 크기. 글자는 지금 크기 그대로 자리만 옮긴다 */
export function homeOf(s: Slide, us: Unit[], { els }: Initial, measure: Measure): Rect {
  const rects = leavesOf(s, us).map(el => {
    const start = els.get(el.id)!
    if (el.type !== 'text' || start.type !== 'text') return bounds(start, measure)
    const now = bounds(el, measure)
    const left = (e: typeof el) => e.x - (e.hug ? anchor(e.align, now.w) : 0)
    return { ...now, x: now.x + left(start) - left(el), y: now.y + start.y - el.y }
  })
  return union(rects)
}
