/** 디자인을 바꿀 슬라이드의 범위 */
import type { Doc, Slide } from '../model/types'
import { slide } from '../store'

/** all: 모든 슬라이드, one: 지금 슬라이드 */
export type Scope = 'all' | 'one'
/** 범위에 드는 슬라이드만 바꾼다 */
export function inScope(doc: Doc, scope: Scope, change: (s: Slide) => Slide): Doc {
  const { id } = slide()
  return { ...doc, slides: doc.slides.map(s => (scope === 'all' || s.id === id ? change(s) : s)) }
}
