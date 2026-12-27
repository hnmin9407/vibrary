/** 요소와 묶음의 값을 바꾸는 기본 도구 */
import type { El, Group, Slide } from '../types'
import { leavesOf, type Unit } from '../groups'

export const mapEls = (s: Slide, ids: Set<string>, f: (e: El) => El): Slide => ({
  ...s,
  els: s.els.map(e => (ids.has(e.id) ? f(e) : e))
})
export const patchEl = (s: Slide, id: string, p: Partial<El>): Slide =>
  mapEls(s, new Set([id]), e => ({ ...e, ...p }) as El)
export const setGroup = (s: Slide, id: string, p: Partial<Group>): Slide => ({
  ...s,
  groups: { ...s.groups, [id]: { ...s.groups[id], ...p } }
})
export const setFlag = (s: Slide, us: Unit[], p: { locked?: boolean; hidden?: boolean; opacity?: number }) =>
  mapEls(s, new Set(leavesOf(s, us).map(e => e.id)), e => ({ ...e, ...p }))
