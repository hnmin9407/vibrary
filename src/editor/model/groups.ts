import type { El, Group, Measure, Rect, Slide } from './types'
import { bounds, union } from './geometry'

/** '단위' = 선택하고 옮기는 대상. 요소 id 또는 묶음 id */
export type Unit = string

export const elOf = (s: Slide, id: string) => s.els.find(e => e.id === id)
export const groupOf = (s: Slide, id: string): Group | undefined => s.groups[id]

/** 안쪽에서 바깥쪽 순서의 상위 묶음 */
export function ancestors(s: Slide, id: Unit): Group[] {
  const out: Group[] = []
  let g = (elOf(s, id) ?? groupOf(s, id))?.gid ?? null
  while (g && s.groups[g]) {
    out.push(s.groups[g])
    g = s.groups[g].gid
  }
  return out
}
/** 요소가 들어 있는 카드 */
export const itemOf = (s: Slide, id: string) => ancestors(s, id).find(g => g.kind === 'item')
export const isWithin = (s: Slide, id: Unit, gid: string) => id === gid || ancestors(s, id).some(g => g.id === gid)

/** 단위에 든 요소들(뒤에서 앞 순서) */
export const leaves = (s: Slide, u: Unit): El[] => s.els.filter(e => isWithin(s, e.id, u))
export const leavesOf = (s: Slide, us: Unit[]): El[] => s.els.filter(e => us.some(u => isWithin(s, e.id, u)))
export const unitBounds = (s: Slide, u: Unit, m: Measure): Rect => union(leaves(s, u).map(e => bounds(e, m)))
export const unitExists = (s: Slide, u: Unit) => !!elOf(s, u) || !!groupOf(s, u)

/** 상위와 하위가 함께 선택되면 상위만 남긴다 */
export const normalize = (s: Slide, us: Unit[]): Unit[] => {
  const uniq = [...new Set(us)].filter(u => unitExists(s, u))
  return uniq.filter(u => !ancestors(s, u).some(g => uniq.includes(g.id)))
}

/**
 * 요소를 눌렀을 때 선택될 후보. 같은 자리를 다시 누르면 다음 후보로 간다.
 * 어떤 요소든 규칙은 같다: 묶은 것은 묶음이 먼저, 아니면 보이는 그것이 바로 선택된다.
 */
export function pickOrder(s: Slide, el: El): Unit[] {
  const up = ancestors(s, el.id)
  const bundles = up
    .filter(g => g.kind === 'bundle')
    .toReversed()
    .map(g => g.id)
  const item = el.type === 'shape' && el.role === 'bg' ? up.find(g => g.kind === 'item') : undefined
  return [...bundles, item ? item.id : el.id]
}

export function unitName(s: Slide, u: Unit): string {
  const g = groupOf(s, u)
  if (g) {
    const p = g.gid ? s.groups[g.gid] : undefined
    return g.kind === 'item' && p?.list ? `${g.name} ${p.list.items.indexOf(g.id) + 1}` : g.name
  }
  const e = elOf(s, u)
  if (!e) return ''
  if (e.name) return e.name
  if (e.type === 'text')
    return (
      e.html
        .replace(/<br>/g, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .slice(0, 24) || '글자'
    )
  if (e.type === 'shape') return e.kind === 'rect' ? '사각형' : '원'
  return e.type === 'line' ? '구분선' : e.type === 'icon' ? '아이콘' : e.logo ? '로고' : '사진'
}

/** 모서리를 끌거나 크기를 입력할 때 항상 비율을 지키는 것 */
export function keepsRatio(s: Slide, us: Unit[]): boolean {
  if (us.length !== 1) return true
  const el = elOf(s, us[0])
  if (!el) return groupOf(s, us[0])?.kind === 'bundle'
  return el.type === 'icon' || (el.type === 'image' && !!el.logo)
}
