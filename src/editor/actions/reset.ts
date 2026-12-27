/** 바꾼 값을 처음 값으로 되돌리기 */
import type { El } from '../model/types'
import { unwritten } from '../model/create'
import { mapEls } from '../model/ops'
import { commit, finishEdit, initial, slide } from '../store'

/** 되돌리는 동작. 이미 처음 값이면 null */
export type Reset = (() => unknown) | null

export const resetTo = <T>(value: T, start: T, set: (value: T) => unknown): Reset =>
  value === start ? null : () => set(start)

/** 고른 요소들을 저마다의 처음 값으로. along: 이 값을 되돌릴 때 함께 되돌릴 값 */
export function resetEls<T extends El>(els: T[], key: keyof T, along: (keyof T)[] = []): Reset {
  const { els: starts } = initial()
  const start = (el: El) => starts.get(el.id) as T
  if (els.every(el => (el[key] ?? unwritten(key)) === (start(el)[key] ?? unwritten(key)))) return null
  return () => {
    finishEdit()
    const back = (el: El) =>
      ({ ...el, ...Object.fromEntries([key, ...along].map(k => [k, start(el)[k]])) }) as unknown as El
    commit(mapEls(slide(), new Set(els.map(el => el.id)), back))
  }
}
