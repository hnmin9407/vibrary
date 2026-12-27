/** 그림에서 배경을 뺀, 실제로 그려진 부분을 찾는다 */
import type { Rect } from '../editor/model/types'

/** 배경과 이만큼 다르면 그림으로 본다(0~255). 한 줄에 그런 점이 이 비율보다 많아야 한다 */
const DIFFERENCE = 24
const INKED = 0.004
/** 구석이 이보다 어두우면 배경 없이 가득 찬 그림이다 */
const PALE = 225
const WHITE = [255, 255, 255]

export async function decode(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
/** 배경색과, 그려진 부분을 감싸는 상자. 왼쪽 위 구석의 색을 배경으로 본다 */
export function figureIn(image: HTMLImageElement): { background: string; figure: Rect } {
  const { naturalWidth: w, naturalHeight: h } = image
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0)
  const { data } = pen.getImageData(0, 0, w, h)
  const corner = Array.from(data.slice(0, 3))
  const back = corner.every(c => c > PALE) ? corner : WHITE
  const rows = new Uint32Array(h)
  const columns = new Uint32Array(w)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const at = (y * w + x) * 4
      if (!back.some((c, i) => Math.abs(data[at + i] - c) > DIFFERENCE)) continue
      rows[y]++
      columns[x]++
    }
  const [top, bottom] = [rows.findIndex(n => n > w * INKED), rows.findLastIndex(n => n > w * INKED)]
  const [left, right] = [columns.findIndex(n => n > h * INKED), columns.findLastIndex(n => n > h * INKED)]
  const empty = top < 0 || left < 0
  const figure = empty ? { x: 0, y: 0, w, h } : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }
  return { background: `rgb(${back.join()})`, figure }
}
