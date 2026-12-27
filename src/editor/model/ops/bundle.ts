import type { El, Slide } from '../types'
import { ancestors, elOf, leaves, type Unit } from '../groups'
import { uid } from '../uid'

export function bundle(s: Slide, us: Unit[]): { slide: Slide; id: string } | null {
  if (us.length < 2) return null
  // 카드 일부만 떼어 묶으면 목록이 깨지므로, 같은 칸 안에 있을 때만 그 안에 묶는다
  const parents = us.map(u => (elOf(s, u) ?? s.groups[u]).gid)
  const same = parents.every(p => p === parents[0])
  if (us.some(u => s.groups[u]?.kind === 'item') || (!same && us.some(u => ancestors(s, u).length))) return null
  const id = uid('g')
  const groups: Slide['groups'] = { ...s.groups, [id]: { id, kind: 'bundle', name: '묶음', gid: parents[0] } }
  us.forEach(u => {
    if (groups[u]) groups[u] = { ...groups[u], gid: id }
  })
  const els = s.els.map(e => (us.includes(e.id) ? { ...e, gid: id } : e))
  // 묶은 요소는 가장 앞 요소의 자리로 모아, 사이에 다른 요소가 끼지 않게 한다
  const n = { ...s, els, groups }
  const mine = new Set(leaves(n, id).map(e => e.id)),
    last = els.reduce((a, e, i) => (mine.has(e.id) ? i : a), 0)
  const rest = els.filter((e, i) => !mine.has(e.id) && i < last),
    after = els.filter((e, i) => !mine.has(e.id) && i > last)
  return { slide: { ...n, els: [...rest, ...els.filter(e => mine.has(e.id)), ...after] }, id }
}
export function unbundle(s: Slide, id: string): { slide: Slide; units: Unit[] } {
  const g = s.groups[id],
    drop = new Set([id, ...(g.list?.items ?? [])]),
    units: Unit[] = []
  const groups: Slide['groups'] = {}
  for (const c of Object.values(s.groups)) {
    if (drop.has(c.id)) continue
    const inside = c.gid && drop.has(c.gid)
    groups[c.id] = inside ? { ...c, gid: g.gid } : c
    if (inside) units.push(c.id)
  }
  const els = s.els.map(e => {
    if (!e.gid || !drop.has(e.gid)) return e
    units.push(e.id)
    const { role: _r, ...rest } = e as El & { role?: string }
    if (g.kind === 'bundle') return { ...e, gid: g.gid }
    // 카드에서 잰 처음 자리는 카드가 없어지면 쓸 수 없다
    const made = e.made && { ...e.made, x: e.x, y: e.y, w: e.w, h: e.h }
    return { ...rest, made, gid: g.gid } as El
  })
  return { slide: { ...s, els, groups }, units }
}
