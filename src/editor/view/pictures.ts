/** 사진 파일을 한 번만 읽어 함께 쓴다 */
import { useEffect, useState } from 'react'
import type { Size } from '../model/geometry'
import { isFixed, pictureSize, type Framed } from '../model/photoFit'

const pictures = new Map<string, Promise<HTMLImageElement | null>>()
export function loadPicture(src: string) {
  const found = pictures.get(src)
  if (found) return found
  const image = new Image()
  image.src = src
  const ready = image.decode().then(
    () => image,
    () => null
  )
  pictures.set(src, ready)
  return ready
}
export const naturalSize = (image: HTMLImageElement): Size => ({ w: image.naturalWidth, h: image.naturalHeight })

/** 위치를 바꿔도 모든 사진이 그대로인 방향. 사진을 읽기 전에는 없는 것으로 본다 */
export function useFixedAxes(photos: (Framed & { src: string | null })[]) {
  const [sizes, setSizes] = useState<ReadonlyMap<string, Size | null>>(new Map())
  useEffect(() => {
    for (const { src } of photos) {
      if (!src || sizes.has(src)) continue
      void loadPicture(src).then(image =>
        setSizes(now => (now.has(src) ? now : new Map(now).set(src, image && naturalSize(image))))
      )
    }
  }, [photos, sizes])
  const fixed = (side: 'w' | 'h') =>
    photos.every(photo => {
      if (!photo.src) return true
      const natural = sizes.get(photo.src)
      return !!natural && isFixed(photo[side] - pictureSize(photo, natural)[side])
    })
  return { x: fixed('w'), y: fixed('h') }
}
