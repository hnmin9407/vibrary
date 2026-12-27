/** 내용을 레이아웃에 넣어 슬라이드를 만든다 */
import type { Content, Item, LayoutRef } from '../content'
import { DEFAULT_LOGO, type Theme } from '../theme'
import { MOODS } from '../theme/moods'
import type { Slide } from '../types'
import { uid } from '../uid'
import { Builder, type Built, type Env } from './builder'
import { arranged, layoutOf } from './layouts'
import { itemPrompts, PROMPTS } from './prompts'
import { readContent } from './slots'
import type { PlacedLogo } from './logoRow'
import type { Layout } from './types'

/** 없어도 모양이 갖춰지는 글. 넣겠다고 할 때만 나타난다 */
const OPTIONAL: Content = { lead: '', sub: '', foot: '', tag: '', by: '' }
const defined = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

/** 내용이 없으면 레이아웃의 예시를, 있으면 빠진 자리만 채운다. 일부러 지운 빈 글은 그대로 둔다 */
function fillContent({ sample, items: list }: Layout, content: Content): Content & { items: Item[] } {
  const from = Object.keys(content).length ? { ...PROMPTS, ...OPTIONAL, ...defined(content) } : sample
  const items = from.items ?? sample.items?.map(() => ({})) ?? []
  return { ...from, items: items.map((item, i) => ({ ...itemPrompts(i, list?.cells), ...defined(item) })) }
}
/** 레이아웃, 공통 디자인, 이 슬라이드의 순서로 정한 로고의 모습 */
export function logoStyleOf({ id, logoStyle }: LayoutRef, theme: Theme): PlacedLogo {
  const { logo: place = 'bottom' } = arranged(id, MOODS[theme.mood])
  return { ...DEFAULT_LOGO, place, ...theme.logoStyle, ...logoStyle }
}
export function build(ref: LayoutRef, content: Content, env: Env): Built {
  const layout = arranged(ref.id, env.mood)
  const full = fillContent(layout, content)
  const logo = logoStyleOf(ref, env.theme)
  const builder = new Builder(env, ref, { ...logo, place: env.logoAt?.(layout) ?? logo.place })
  layout.build(builder, { ...full, items: full.items.slice(0, layout.items?.max) })
  return builder.result()
}
export const contentOf = (s: Slide): Content => readContent(s, layoutOf(s.layout.id))
export function layoutSlide(ref: LayoutRef, content: Content, env: Env): Slide {
  return { id: uid('s'), ...build(ref, content, env), layout: ref, spare: content }
}
/** 레이아웃이 직접 그리는 글자 */
const DECORATION = '0123456789STEPVSQ“'
/** 글꼴을 미리 불러올 때 쓰는, 새 슬라이드에 나오는 모든 글 */
export const PROMPT_TEXT = JSON.stringify([PROMPTS, itemPrompts(0)]) + DECORATION
