/** 칸 안에 놓인 사진의 크기와, 움직일 수 있는 여유 */
import { DEFAULT_ZOOM } from '../config'
import type { Size } from './geometry'
import type { ImageEl } from './types'

export type Framed = Size & Pick<ImageEl, 'fit' | 'zoom'>

/** natural: 사진 파일의 원래 크기 */
export function pictureSize({ w, h, fit, zoom = DEFAULT_ZOOM }: Framed, natural: Size): Size {
  const pick = fit === 'cover' ? Math.max : Math.min
  const k = pick(w / natural.w, h / natural.h) * (zoom / 100)
  return { w: natural.w * k, h: natural.h * k }
}
/** 칸과 사진의 길이가 같아 위치를 바꿔도 그대로인지 */
export const isFixed = (room: number) => Math.abs(room) < 1
