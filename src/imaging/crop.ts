/** 그림의 위아래에서 배경만 있는 부분을 잘라 낸다 */
import type { Drawn } from './types'

/** 배경과 이만큼 다르면 그림으로 본다(0~255). 한 줄에 그런 점이 이 비율보다 많아야 한다 */
const DIFFERENCE = 24
const INKED = 0.004
/** 남겨 두는 여백. 그림 높이에 견준 비율 */
const MARGIN = 0.05
const JPEG_QUALITY = 0.95

type Pixels = Pick<ImageData, 'data' | 'width' | 'height'>
/** 배경이 아닌 것이 있는 첫 줄과 마지막 줄. 위쪽 구석의 색을 배경으로 본다 */
function inkedRows({ data, width, height }: Pixels) {
  const far = (at: number) => [0, 1, 2].some(c => Math.abs(data[at + c] - data[c]) > DIFFERENCE)
  const inked = (row: number) => {
    let count = 0
    for (let x = 0; x < width; x++) if (far((row * width + x) * 4)) count++
    return count > width * INKED
  }
  const rows = Array.from({ length: height }, (_, row) => row)
  return { first: rows.findIndex(inked), last: rows.findLastIndex(inked) }
}
/** foot: 아래에 비워 둘 높이. 그림의 폭에 견준 비율. 모자라면 배경색으로 채운다 */
export async function crop(src: string, foot: number): Promise<Pick<Drawn, 'src' | 'size'>> {
  const image = new Image()
  image.src = src
  await image.decode()
  const { naturalWidth: w, naturalHeight: h } = image
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0)
  const pixels = pen.getImageData(0, 0, w, h)
  const { first, last } = inkedRows(pixels)
  if (first < 0) return { src, size: { w, h } }
  const margin = Math.round(h * MARGIN)
  const top = Math.max(0, first - margin)
  const bottom = last + 1 + Math.max(margin, Math.round(w * foot))
  canvas.height = bottom - top
  pen.fillStyle = `rgb(${pixels.data.slice(0, 3).join()})`
  pen.fillRect(0, 0, w, canvas.height)
  pen.drawImage(image, 0, -top)
  return { src: canvas.toDataURL('image/jpeg', JPEG_QUALITY), size: { w, h: canvas.height } }
}
