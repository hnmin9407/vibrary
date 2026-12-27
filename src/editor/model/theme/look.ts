/** 글 전체의 디자인과, 한 슬라이드에서만 다르게 정한 값 */
import type { Doc, Slide } from '../types'
import type { Theme } from '.'

type Look = Partial<Theme>
const worn = new WeakMap<Look, { theme: Theme; own: Theme }>()
/** 이 슬라이드의 디자인. 바뀐 것이 없으면 같은 값을 돌려준다 */
export function themeOf(theme: Theme, { look }: Pick<Slide, 'look'>): Theme {
  if (!look) return theme
  const last = worn.get(look)
  if (last?.theme === theme) return last.own
  const own = { ...theme, ...look }
  worn.set(look, { theme, own })
  return own
}

const looking = (s: Slide, entries: [string, unknown][]): Slide => ({
  ...s,
  look: entries.length ? Object.fromEntries(entries) : undefined
})
/** 모든 슬라이드에 똑같이 적용한다. 따로 정해 둔 값은 사라진다 */
export const dressAll = (doc: Doc, patch: Look): Doc => ({
  ...doc,
  theme: { ...doc.theme, ...patch },
  slides: doc.slides.map(s =>
    s.look
      ? looking(
          s,
          Object.entries(s.look).filter(([key]) => !(key in patch))
        )
      : s
  )
})
/** 한 슬라이드에만 적용한다. 글 전체와 같은 값은 적어 두지 않는다 */
export const dressOne = (doc: Doc, id: string, patch: Look): Doc => ({
  ...doc,
  slides: doc.slides.map(s =>
    s.id === id
      ? looking(
          s,
          Object.entries({ ...s.look, ...patch }).filter(([key, value]) => value !== doc.theme[key as keyof Theme])
        )
      : s
  )
})
