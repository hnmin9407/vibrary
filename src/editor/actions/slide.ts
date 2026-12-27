/** 슬라이드의 바탕, 바탕 이미지, 오버레이. 범위에 드는 슬라이드를 함께 바꾼다 */
import type { BackdropPhoto, Slide } from '../model/types'
import { backdropPhoto } from '../model/create'
import { commit, get, initial } from '../store'
import { inScope, type Scope } from './scope'

const updateSlides = (scope: Scope, change: (s: Slide) => Slide, key?: string) =>
  commit(inScope(get().doc, scope, change), { key })

export const setBackground = (bg: string, scope: Scope) => updateSlides(scope, s => ({ ...s, bg }), 'bg')
export const resetBackground = (scope: Scope) => updateSlides(scope, s => ({ ...s, bg: initial(s).bg }))

export const setBackdrop = (src: string, scope: Scope) =>
  updateSlides(scope, s => ({ ...s, bgPhoto: { ...(s.bgPhoto ?? backdropPhoto(src)), src } }))
export const removeBackdrop = (scope: Scope) => updateSlides(scope, s => ({ ...s, bgPhoto: undefined }))
export const updateBackdrop = (patch: Partial<BackdropPhoto>, scope: Scope, key?: string) =>
  updateSlides(scope, s => (s.bgPhoto ? { ...s, bgPhoto: { ...s.bgPhoto, ...patch } } : s), key && `bgPhoto.${key}`)

/** 레이아웃이 깔아 둔 색은 사진 아래에, 새로 넣은 색은 사진 위에 놓인다 */
export const overlayStartsOver = (s: Slide) => !initial(s).bgTo
const overlaid = (s: Slide, bgTo?: string): Slide => ({
  ...s,
  bgTo,
  bgOver: !bgTo ? undefined : s.bgTo ? s.bgOver : overlayStartsOver(s),
  bgReach: bgTo ? s.bgReach : undefined
})
export const setOverlay = (color: string | null, scope: Scope) =>
  updateSlides(scope, s => overlaid(s, color ?? undefined), 'bgTo')
export const resetOverlay = (scope: Scope) => updateSlides(scope, s => overlaid(s, initial(s).bgTo))
export const updateOverlay = (patch: Pick<Slide, 'bgOver' | 'bgReach'>, scope: Scope, key?: string) =>
  updateSlides(scope, s => (s.bgTo ? { ...s, ...patch } : s), key)
export const resetOverlayPlace = (scope: Scope) =>
  updateSlides(scope, s => (s.bgTo ? { ...s, bgOver: overlayStartsOver(s) } : s))
