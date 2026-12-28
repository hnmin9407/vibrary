/** 원고에서 고른 이미지의 슬라이드로 간다 */
import { image } from '../model/create'
import { BLANK } from '../model/layout'
import type { Picture } from '../model/theme'
import { addSlide, get, goTo } from '../store'
import { newSlide } from './design'

/** target: 슬라이드나 올려 둔 병원 이미지의 id. 병원 이미지의 슬라이드가 없으면 만든다 */
export function visit(target: string, photos: (Picture & { id: string })[]) {
  const { slides, w } = get().doc
  const found = slides.find(s => s.id === target || s.clinicPhoto === target)
  if (found) return goTo(found.id)
  const photo = photos.find(p => p.id === target)
  if (!photo) return
  const h = Math.round((w * photo.h) / photo.w)
  const s = newSlide(BLANK.id, h)
  addSlide({ ...s, h, kind: 'doctor', clinicPhoto: photo.id, els: [image(0, 0, w, h, { src: photo.src }), ...s.els] })
}
