/** 슬라이드 한 장을 편집 화면과 같은 코드로 그려 JPG로 만든다 */
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { loadHeld } from '../fonts'
import { pageOf, type Size } from '../model/geometry'
import { themeOf } from '../model/theme/look'
import type { Doc, Slide } from '../model/types'
import { settleLogo } from '../view/slide/backlight'
import { SlideView } from '../view/slide/SlideView'
import { fontCss } from './fontCss'

const JPEG_QUALITY = 0.95
const SETTLE_MS = 50
/** XML에 적을 수 없는 글자 */
// oxlint-disable-next-line no-control-regex
const UNWRITABLE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g

/** 글꼴을 뺀 앱의 CSS */
const appCss = () =>
  [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .filter(rule => !(rule instanceof CSSFontFaceRule))
    .map(rule => rule.cssText)
    .join('\n')

/** 화면 밖에 그린 슬라이드를 글꼴과 CSS까지 담은 SVG로 */
async function svgOf(slide: Slide, theme: Doc['theme'], { w, h }: Size) {
  const host = document.createElement('div')
  host.className = 'ruler'
  document.body.append(host)
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<SlideView slide={slide} theme={theme} w={w} h={h} scale={1} />))
    const style = document.createElement('style')
    style.textContent = `${await fontCss(host)}\n${appCss()}`
    const body = document.createElement('body')
    body.append(style, host.firstElementChild!.cloneNode(true))
    const html = new XMLSerializer().serializeToString(body).replace(UNWRITABLE, '')
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`
  } finally {
    root.unmount()
    host.remove()
  }
}

/** 그림에 담은 글꼴은 처음 그린 뒤에야 준비되므로, 모습이 더 바뀌지 않을 때까지 다시 그린다 */
async function drawSettled(image: HTMLImageElement, { w, h }: Size) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  const draw = () => {
    pen.drawImage(image, 0, 0)
    return new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer)
  }
  let before = draw()
  for (;;) {
    await new Promise(resolve => setTimeout(resolve, SETTLE_MS))
    const now = draw()
    if (now.every((pixel, i) => pixel === before[i])) return canvas
    before = now
  }
}

export async function slidePicture(slide: Slide, doc: Doc): Promise<Blob> {
  await loadHeld()
  const page = pageOf(doc, slide)
  const settled = await settleLogo(slide, themeOf(doc.theme, slide), page)
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await svgOf(settled, doc.theme, page))}`
  await image.decode()
  const canvas = await drawSettled(image, page)
  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('그리지 못함'))), 'image/jpeg', JPEG_QUALITY)
  )
}
