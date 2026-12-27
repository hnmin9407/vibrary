/** 로고의 크기, 위치, 색을 바꾸는 동작 */
import { logoStyleOf, styleLogo } from '../model/layout'
import { DEFAULT_LOGO, ownStyle, type LogoStyle } from '../model/theme'
import type { Doc, Slide } from '../model/types'
import { commit, envOf, finishEdit, get, slide } from '../store'
import { setTheme } from './design'
import type { Scope } from './scope'

/** 지금 값과, 되돌리면 따를 값. 한 장만 바꿀 때는 글 전체의 값이 처음 값이 된다 */
export function logoStyles(doc: Doc, s: Slide, scope: Scope) {
  if (scope === 'all') {
    const { theme } = get().house
    return { value: { ...DEFAULT_LOGO, ...doc.theme.logoStyle }, base: { ...DEFAULT_LOGO, ...theme.logoStyle } }
  }
  const { theme } = envOf(doc, s)
  return { value: logoStyleOf(s.layout, theme), base: logoStyleOf({ id: s.layout.id }, theme) }
}
/** 준 값만 바꾼다 */
export async function setLogoStyle(patch: Partial<LogoStyle>, scope: Scope, key?: string) {
  const { value, base } = logoStyles(get().doc, slide(), scope)
  const next = { ...value, ...patch }
  if (scope === 'all') return setTheme({ logoStyle: ownStyle(DEFAULT_LOGO, next) }, scope, key)
  finishEdit()
  commit(styleLogo(slide(), ownStyle(base, next), envOf(get().doc, slide())), { key })
}
