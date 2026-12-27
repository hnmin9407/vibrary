/** 색 고르는 창에 보이는 색 묶음과 색 이름 */
import { BRAND_SWATCHES, HIGHLIGHTS, SWATCHES } from '../../config'
import { color, COLOR_NAMES, PALETTE, splitAlpha, type ColorName } from '../../model/theme'

export interface SwatchGroup {
  name: string
  colors: string[]
}
const NAMED = new Map(Object.entries(COLOR_NAMES).map(([name, label]) => [color(name as ColorName), label]))
export function colorName(value: string) {
  const { color: base, alpha } = splitAlpha(value)
  const name = NAMED.get(base) ?? base.toUpperCase()
  return alpha < 100 ? `${name} ${alpha}%` : name
}

/** 디자인 색은 이름으로 저장되어, 메인색을 바꾸면 함께 바뀐다 */
export const THEME_SWATCHES: SwatchGroup[] = [
  { name: '디자인 색', colors: PALETTE },
  { name: '다른 색', colors: SWATCHES }
]
export const BRAND_COLORS: SwatchGroup[] = [{ name: '추천 색', colors: BRAND_SWATCHES }]
export const HIGHLIGHT_COLORS: SwatchGroup[] = [{ name: '추천 색', colors: HIGHLIGHTS }]
