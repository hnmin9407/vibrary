/** 레이아웃을 다시 배치하는 데 필요한 지금 문서의 정보 */
import type { Doc, Slide } from '../model/types'
import { build, contentOf, initialSlide, rebase, type Change, type Env, type Initial } from '../model/layout'
import { pageOf } from '../model/geometry'
import { themeOf } from '../model/theme/look'
import { MOODS } from '../model/theme/moods'
import { textMeasurer } from '../richtext'
import { get, slide, toast } from './state'

/** 슬라이드를 주지 않으면 글 전체의 디자인 */
export function envOf(doc: Pick<Doc, 'w' | 'h' | 'theme'>, s: Pick<Slide, 'look' | 'h'> = {}): Env {
  const theme = themeOf(doc.theme, s)
  return { size: pageOf(doc, s), theme, mood: MOODS[theme.mood], measure: textMeasurer(theme) }
}

const cached = new WeakMap<Slide, { doc: Doc; value: Initial }>()
/** 슬라이드의 처음 값 */
export function initial(s = slide()): Initial {
  const { doc } = get()
  const last = cached.get(s)
  if (last?.doc.theme === doc.theme && last.doc.h === doc.h) return last.value
  const value = initialSlide(s, envOf(doc, s))
  cached.set(s, { doc, value })
  return value
}

/** 내용이 바뀐 슬라이드를 같은 디자인으로 다시 배치한다. old는 바뀌기 전 */
export function reflow(now: Slide, old: Slide, change: Omit<Partial<Change>, 'before' | 'env'> = {}): Slide {
  const env = envOf(get().doc, now)
  const next = rebase(now, { ...change, before: env, env }, old)
  if (build(next.layout, contentOf(next), env).tight) toast('글자 넘침')
  return next
}
