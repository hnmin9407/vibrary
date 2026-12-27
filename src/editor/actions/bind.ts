/** 고른 요소의 값 하나를 패널의 칸과 잇는다 */
import type { El } from '../model/types'
import { unwritten } from '../model/create'
import { update } from './arrange'
import { resetEls } from './reset'

/** 고른 요소들이 함께 가진 값. 서로 다르면 'mixed' */
export function sharedValue<T extends El, K extends keyof T & string>(els: T[], key: K): NonNullable<T[K]> | 'mixed' {
  const [first, ...rest] = els.map(el => (el[key] ?? unwritten(key)) as NonNullable<T[K]>)
  return rest.every(value => value === first) ? first : 'mixed'
}

export function bindEls<T extends El>(els: T[]) {
  const bind = <K extends keyof T & string>(key: K, merge?: string) => ({
    set: (value: T[K]) => update(els, { [key]: value } as unknown as Partial<T>, merge),
    reset: resetEls(els, key)
  })
  return {
    /** 한 번에 고르거나 켜고 끄는 값 */
    choice: <K extends keyof T & string>(key: K) => ({ value: sharedValue(els, key), ...bind(key) }),
    /** 이어서 조절하는 숫자. 이어진 조절은 되돌리기 한 단계가 된다 */
    slider: <K extends keyof T & string>(key: K) => {
      const value = sharedValue(els, key)
      return { value: value === 'mixed' ? null : (value as number), ...bind(key, key) }
    }
  }
}
