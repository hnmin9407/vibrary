/** 로고가 차지하는 한 줄과, 그 줄을 비운 나머지의 높이 */
import { LOGO_MAX } from '../../config'
import type { Rect } from '../types'
import type { Size } from '../geometry'
import type { LogoPlace, LogoStyle, Picture } from '../theme'
import type { Mood } from '../theme/moods'

/** 자리를 정한 로고 */
export type PlacedLogo = LogoStyle & { place: LogoPlace }

function rowOf({ logoRow }: Mood, { place, scale }: PlacedLogo) {
  const low = place.startsWith('bottom')
  return {
    low,
    ...logoRow[low ? 'bottom' : 'top'],
    max: { w: LOGO_MAX.w * (scale / 100), h: LOGO_MAX.h * (scale / 100) }
  }
}
/**
 * top, bottom: 내용이 시작하는 높이와 끝나는 높이
 * ceil, floor: 끝까지 채우는 사진과 면이 시작하고 끝나는 높이
 */
export function contentRange({ h }: Size, mood: Mood, logo: Picture | null, style: PlacedLogo) {
  const { edge } = mood
  const at = rowOf(mood, style)
  const parted = !!logo && style.flow === 'room'
  const row = parted ? at.edge + at.max.h + at.gap : edge
  if (!at.low) return { top: row, bottom: h - edge, ceil: parted ? row : 0, floor: h }
  return { top: edge, bottom: h - row, ceil: 0, floor: parted ? h - row : h }
}
export function logoRect(page: Size, mood: Mood, logo: Picture, style: PlacedLogo): Rect {
  const { low, edge, max } = rowOf(mood, style)
  const k = Math.min(max.w / logo.w, max.h / logo.h)
  const [w, h] = [Math.round(logo.w * k), Math.round(logo.h * k)]
  const { margin } = mood
  const right = page.w - margin - w
  const x = style.place.endsWith('Left') ? margin : style.place.endsWith('Right') ? right : (page.w - w) / 2
  const row = low ? page.h - edge - max.h : edge
  return { x, y: row + (max.h - h) / 2, w, h }
}
