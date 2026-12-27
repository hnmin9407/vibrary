/** 사진을 한쪽에서부터 덮는 색이 번지는 모양 */
import { DEFAULT_SHADE_REACH } from '../config'
import type { ImageEl } from './types'

/** 이어지는 색이 투명한 높이와 가장 진한 높이(%) */
export interface Stops {
  clear: number
  solid: number
}
/** 번지는 높이 가운데 가장 진한 색으로 채우는 비율 */
const SOLID_SHARE = 0.37

export function shadeStops(shade: NonNullable<ImageEl['shade']>, reach = DEFAULT_SHADE_REACH): Stops {
  const solid = reach * SOLID_SHARE
  return shade === 'top' ? { clear: reach, solid } : { clear: 100 - reach, solid: 100 - solid }
}
