/** 선으로 칸을 나누는 배치의 기호. 실제 배치에서 사진, 나누는 선, 제목만 줄여 그린다 */
import { build, defaultRef, layoutOf } from '../model/layout'
import { DEFAULT_THEME, type MoodId } from '../model/theme'
import { envOf } from '../store'
import type { Glyph } from './layoutGlyphs'

const PAGE = 1080
/** 기호를 그리는 칸의 크기 */
const UNIT = 36
const TITLE = { slot: 'title', w: 13 }
const ITEM = { slot: 'item.title', w: 5 }

const made = new Map<string, Glyph>()
export function gridGlyph(id: string, mood: MoodId): Glyph {
  const key = `${mood}:${id}`
  const old = made.get(key)
  if (old) return old
  const env = envOf({ w: PAGE, h: PAGE, theme: { ...DEFAULT_THEME, mood } })
  const at = (v: number) => Math.round((v / PAGE) * UNIT * 10) / 10
  let [photo, line] = ['', '']
  for (const el of build(defaultRef(id), layoutOf(id).sample, env).els) {
    if (el.type === 'image') photo += `M${at(el.x)} ${at(el.y)}h${at(el.w)}v${at(el.h)}h${-at(el.w)}z`
    if (el.type === 'line') line += `M${at(el.x)} ${at(el.y)}l${at(el.w)} ${at(el.h)}`
    if (el.type !== 'text') continue
    const text = [TITLE, ITEM].find(t => t.slot === el.slot)
    if (text) line += `M${at(el.x)} ${at(el.y + (el.fs * el.lh) / 2)}h${text.w}`
  }
  const glyph = { photo, line }
  made.set(key, glyph)
  return glyph
}
