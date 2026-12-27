/**
 * 레이아웃, 무드, 비율, 글이 바뀌었을 때 슬라이드를 다시 배치한다.
 * 바꾸기 전의 기본 모양과 지금 모양을 견주어, 직접 고친 값은 지키고 나머지만 새 기본값으로 바꾼다.
 */
import type { Content, LayoutRef } from '../content'
import type { El, Group, Slide } from '../types'
import { round } from '../geometry'
import { ancestors, leaves } from '../groups'
import { build, contentOf } from './build'
import type { Built, Env } from './builder'
import { layoutList, slotKey } from './slots'

const GEOMETRY = new Set(['x', 'y', 'w', 'h', 'cellH', 'minH'])
const KEEP = new Set(['id', 'gid', 'slot', 'type', 'items'])

/** 옮긴 거리와 바꾼 크기는 더하고, 다른 값은 고치지 않았을 때만 새 값으로 바꾼다 */
function merge<T extends object>(now: T, from: T, to: T): T {
  const [n, a, b] = [now, from, to] as Record<string, unknown>[]
  const next = { ...n }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (KEEP.has(key)) continue
    if (GEOMETRY.has(key)) next[key] = round((n[key] as number) + (b[key] as number) - (a[key] as number))
    else if (n[key] === a[key]) next[key] = b[key]
  }
  return next as T
}

/** 자리 이름으로 찾는 요소들 */
const keyed = (s: Slide) => new Map(s.els.flatMap(el => (slotKey(s, el) ? [[slotKey(s, el)!, el] as const] : [])))
const isLayoutGroup = (s: Slide, g: Group) => !!g.slot || (g.kind === 'item' && !!g.gid && !!s.groups[g.gid]?.slot)
const ownGroups = (s: Slide) => Object.fromEntries(Object.entries(s.groups).filter(([, g]) => !isLayoutGroup(s, g)))

export interface Change {
  before: Env
  env: Env
  layout?: LayoutRef
  /** 새 내용. 주지 않으면 지금 내용 */
  content?: Content
  /** 항목을 더하거나 빼거나 옮겼을 때, 새 순서의 각 항목이 원래 몇 번째였는지. 새 항목은 -1 */
  order?: number[]
}
interface Stages {
  now: Slide
  from: Slide
  to: Slide
  /** 새 순서의 항목이 원래 몇 번째였는지 */
  origin: (index: number) => number
}

/** 목록과 카드의 묶음. 같은 항목은 묶음을 이어 쓰고, 새 묶음 이름에서 실제 이름을 찾는 표를 함께 준다 */
function mergeGroups({ now, from, to, origin }: Stages) {
  const groups: Record<string, Group> = ownGroups(now)
  const names = new Map<string, string>()
  const [mine, base, next] = [now, from, to].map(layoutList)
  if (!next || (base && !mine)) return { groups, names }
  const listId = mine?.id ?? next.id
  for (const [i, id] of next.list!.items.entries()) {
    const card = to.groups[id]
    const old = now.groups[mine?.list!.items[origin(i)] ?? '']
    const start = from.groups[base?.list!.items[origin(i)] ?? '']
    const cell = old?.cell && start?.cell ? merge(old.cell, start.cell, card.cell!) : card.cell
    names.set(id, old?.id ?? id)
    groups[old?.id ?? id] = { ...(old ?? card), cell, gid: listId }
  }
  const list = mine && base ? merge(mine.list!, base.list!, next.list!) : next.list!
  groups[listId] = { ...(mine ?? next), list: { ...list, items: next.list!.items.map(id => names.get(id)!) } }
  return { groups, names }
}

/** 레이아웃이 놓은 요소의 앞뒤 순서를 직접 바꾸지 않았는지 */
function inOrder(now: Map<string, El>, from: Map<string, El>) {
  const shared = (a: Map<string, El>, b: Map<string, El>) => [...a.keys()].filter(key => b.has(key)).join()
  return shared(now, from) === shared(from, now)
}
/** 레이아웃의 순서대로 놓은 요소(laid) 사이에 직접 넣은 요소를 넣는다. 바로 위에 있던 요소의 아래에 둔다 */
function withOwn(now: Slide, laid: El[], replaced: Map<El, El>) {
  const els = [...laid]
  let above: El | null = null
  for (const el of now.els.toReversed()) {
    if (slotKey(now, el)) above = replaced.get(el) ?? above
    else {
      els.splice(above ? els.indexOf(above) : els.length, 0, el)
      above = el
    }
  }
  return els
}

/** 요소를 새 모양으로 바꾼다. 순서를 직접 바꿨으면 지금 순서를 지키고, 새 요소는 레이아웃에서 바로 앞에 있던 요소 다음에 넣는다 */
function mergeEls({ now, from, to, origin }: Stages, names: Map<string, string>) {
  const [mine, base] = [keyed(now), keyed(from)]
  const replaced = new Map<El, El>()
  const added: { el: El; after: El | null }[] = []
  // 목록에 새로 생긴 요소는 목록의 잠금을 따른다
  const list = layoutList(now)
  const open = !!list && leaves(now, list.id).every(e => !e.locked)
  const laid: El[] = []
  for (const [key, el] of keyed(to)) {
    const [, index, slot] = /^(\d+):(.*)$/.exec(key) ?? []
    const oldKey = index === undefined ? key : `${origin(Number(index))}:${slot}`
    const [old, start] = [mine.get(oldKey), base.get(oldKey)]
    const gid = el.gid && names.get(el.gid)
    // 직접 지운 요소는 다시 만들지 않는다
    if ((!old && start) || (el.gid && !gid)) continue
    const next: El =
      old && start && old.type === el.type ? merge(old, start, el) : { ...el, gid: gid ?? null, locked: !(gid && open) }
    if (old) replaced.set(old, next)
    else added.push({ el: next, after: laid.at(-1) ?? null })
    laid.push(next)
  }
  if (inOrder(mine, base)) return withOwn(now, laid, replaced)
  const els = now.els.flatMap(el => replaced.get(el) ?? (slotKey(now, el) ? [] : el))
  for (const { el, after } of added) els.splice(after ? els.indexOf(after) + 1 : 0, 0, el)
  return els
}

const backdrop = ({ bg, bgTo }: Slide) => ({ bg, bgTo })

/** old: 글을 고치기 전의 슬라이드. 고친 글이 없으면 지금 슬라이드와 같다 */
export function rebase(now: Slide, change: Change, old: Slide = now): Slide {
  const { before, env, order, layout = now.layout, content = contentOf(now) } = change
  const asSlide = (b: Built): Slide => ({ ...now, ...b })
  const stages: Stages = {
    now,
    from: asSlide(build(now.layout, contentOf(old), before)),
    to: asSlide(build(layout, content, env)),
    origin: i => (order ? order[i] : i)
  }
  const { groups, names } = mergeGroups(stages)
  const els = mergeEls(stages, names)
  const { bg, bgTo } = merge(backdrop(now), backdrop(stages.from), backdrop(stages.to))
  return { ...now, bg, bgTo, els, groups, layout, spare: content }
}

const LOOSE = new Set(['id', 'gid', 'locked'])
const sameLook = (a: El, b: El) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    key => LOOSE.has(key) || JSON.stringify(a[key as keyof El]) === JSON.stringify(b[key as keyof El])
  )
/** 레이아웃이 놓은 것을 옮기거나 꾸미거나 지우지 않았는지 */
export function isUntouched(s: Slide, env: Env): boolean {
  const { id, logo, logoStyle } = s.layout
  const { els } = build({ id, logo, logoStyle }, contentOf(s), env)
  const placed = s.els.filter(e => e.slot)
  return placed.length === els.length && placed.every((e, i) => sameLook(e, els[i]))
}

/** 다른 레이아웃으로 바꾼다. 내용과 직접 추가한 요소는 남긴다 */
export function changeLayout(s: Slide, to: LayoutRef, env: Env): Slide {
  const { logo, logoStyle } = s.layout
  const layout = { ...to, logo, logoStyle }
  const content = contentOf(s)
  const { bg, bgTo, els, groups } = build(layout, content, env)
  const own = s.els.filter(e => !e.slot)
  const kept = new Set(own.flatMap(e => ancestors(s, e.id).map(g => g.id)))
  const old = Object.fromEntries(Object.entries(ownGroups(s)).filter(([id]) => kept.has(id)))
  const free = own.map(e => (e.gid && !old[e.gid] ? { ...e, gid: null } : e))
  return {
    ...s,
    bg,
    bgTo,
    bgOver: undefined,
    bgReach: undefined,
    els: [...els, ...free],
    groups: { ...old, ...groups },
    layout,
    spare: content
  }
}
