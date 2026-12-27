/** 패널이 다루는 디자인. 왼쪽 공통은 모든 슬라이드, 오른쪽은 지금 슬라이드에 적용된다 */
import { createContext, useContext } from 'react'
import type { Scope } from '../actions'
import type { Theme } from '../model/theme'
import type { Slide } from '../model/types'
import { useEditor, useSlide, useTheme } from '../store'

export const ScopeContext = createContext<Scope>('one')

interface Design {
  scope: Scope
  theme: Theme
  /** 되돌리면 돌아갈 디자인 */
  base: Theme
  slides: Slide[]
}
export function useDesign(): Design {
  const scope = useContext(ScopeContext)
  const doc = useEditor(s => s.doc)
  const slide = useSlide()
  const theme = useTheme()
  const house = useEditor(s => s.house.theme)
  if (scope === 'all') return { scope, theme: doc.theme, base: house, slides: doc.slides }
  return { scope, theme, base: doc.theme, slides: [slide] }
}
