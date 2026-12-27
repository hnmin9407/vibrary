/** 한 슬라이드의 로고. 정한 자리에 놓이고, 내용이 자리를 비켜 주거나 그 위에 얹힌다 */
import type { LogoStyle, Picture } from '../theme'
import type { El, Slide } from '../types'
import { build, contentOf } from './build'
import type { Env } from './builder'
import { rebase } from './rebase'
import { LOGO_SLOT } from './slots'

const placed = (s: Slide, env: Env) => build(s.layout, contentOf(s), env).els.find(e => e.slot === LOGO_SLOT)

/** 이 슬라이드에만 쓰는 로고를 넣는다 */
export function withLogo(s: Slide, logo: Picture, env: Env): Slide {
  const next = rebase(s, { before: env, env, layout: { ...s.layout, logo } })
  return { ...next, els: [...next.els.filter(e => e.slot !== LOGO_SLOT), placed(next, env)!] }
}
/** 이 슬라이드의 로고만 다르게 보인다. 색과 투명도는 늘 정한 값을 따르고, 자리를 고르면 끌어서 옮긴 것은 버린다 */
export function styleLogo(s: Slide, logoStyle: Partial<LogoStyle>, env: Env): Slide {
  const next = rebase(s, { before: env, env, layout: { ...s.layout, logoStyle } })
  const home = placed(next, env)
  if (home?.type !== 'image') return next
  const { x, y, w, h, opacity, logoTone } = home
  const old = s.layout.logoStyle
  const kept = logoStyle.place === old?.place && logoStyle.flow === old?.flow
  const look = { opacity, logoTone, ...(!kept && { x, y, w, h }) }
  return { ...next, els: next.els.map(e => (e.slot === LOGO_SLOT ? ({ ...e, ...look } as El) : e)) }
}
/** 이 슬라이드에서만 정한 모습을 버리고 공통 모습을 따른다 */
export const shareLogo = (s: Slide, env: Env) => styleLogo(s, {}, env)
/** 넣은 로고를 지웠으면 비워 둔 자리를 내용이 다시 쓴다 */
export function reclaimLogo(s: Slide, env: Env): Slide {
  if (!s.layout.logo || s.els.some(e => e.slot === LOGO_SLOT)) return s
  return rebase(s, { before: env, env, layout: { ...s.layout, logo: undefined, logoStyle: undefined } })
}
