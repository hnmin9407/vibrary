/** 칸 안의 사진을 끄는 중에 휠을 굴리면 사진 크기를 바꾼다 */
import { useEffect, useEffectEvent, useRef, type RefObject } from 'react'
import { DEFAULT_ZOOM, PHOTO_WHEEL, RANGE } from '../../config'
import { clamp } from '../../model/geometry'
import type { Gesture, Input } from './gestures'

const { min, max } = RANGE.photoZoom
const { step, turn } = PHOTO_WHEEL
/** 휠을 굴린 쪽으로 가장 가까운 단계 */
const nextZoom = (now: number, up: boolean) =>
  clamp((up ? Math.floor(now / step) + 1 : Math.ceil(now / step) - 1) * step, min, max)

interface Pointer {
  heldPhoto: () => Gesture['photo']
  inputAt: (e: WheelEvent) => Input
}
export function usePhotoWheel(area: RefObject<HTMLElement | null>, { heldPhoto, inputAt }: Pointer) {
  /** 아직 한 단계가 되지 않은 움직임 */
  const rest = useRef(0)
  const onWheel = useEffectEvent((e: WheelEvent) => {
    const photo = heldPhoto()
    if (!photo) return
    e.preventDefault()
    rest.current += e.deltaY
    if (Math.abs(rest.current) < turn) return
    const up = rest.current < 0
    rest.current = 0
    photo.setZoom(nextZoom(photo.zoom() ?? DEFAULT_ZOOM, up), inputAt(e))
  })
  useEffect(() => {
    const box = area.current!
    // React의 onWheel로는 화면이 함께 굴러가는 것을 막을 수 없다
    const listener = (e: WheelEvent) => onWheel(e)
    box.addEventListener('wheel', listener, { passive: false })
    return () => box.removeEventListener('wheel', listener)
  }, [area])
}
