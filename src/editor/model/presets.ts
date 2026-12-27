/** 도구 줄에서 넣는 요소들. 크기와 자리는 여기서 정한다 */
import { DEFAULT_STROKE, MARGIN, PHOTO_BOX } from '../config'
import type { El, Slide, TextEl } from './types'
import type { Size } from './geometry'
import { clamp } from './geometry'
import { cardList, icon, image, line, shape, text } from './create'
import { color, FONT, type Picture } from './theme'

/** 한 번에 넣는 것. unit은 넣은 뒤 선택할 요소나 묶음 */
export interface Piece {
  els: El[]
  groups: Slide['groups']
  unit: string
}
const single = (el: El): Piece => ({ els: [el], groups: {}, unit: el.id })

const TEXT_Y = 400
const SHAPE = 300
const FRAME = { w: 500, h: 300 }
const LINE = 600
const ICON = 120
const CARDS = { y: 330, cols: 2, cellH: 220, count: 4 }
const centered = (page: Size, w: number, h: number) => [(page.w - w) / 2, (page.h - h) / 2, w, h] as const

/** 새로 넣는 글자의 종류 */
export const TEXT_PRESETS: { name: string; style: Partial<TextEl> & { fs: number } }[] = [
  { name: '큰 제목', style: { fs: 72, fw: 800, lh: 1.25, ls: -2, ff: FONT.title } },
  { name: '소제목', style: { fs: 46, fw: 700, lh: 1.3, ls: -1, ff: FONT.title } },
  { name: '본문', style: { fs: 32, fw: 500 } },
  { name: '작은 글', style: { fs: 24, fw: 600, color: color('sub') } }
]

export const newText = (preset: (typeof TEXT_PRESETS)[number]) =>
  single(text(preset.name, MARGIN, TEXT_Y, preset.style))
export const newParagraph = (html: string, page: Size) =>
  single(text(html, MARGIN, TEXT_Y, { fs: 32, hug: false, w: page.w - MARGIN * 2 }))
export const newShapes: { name: string; preview: 'rect' | 'ellipse' | 'frame'; make: (page: Size) => Piece }[] = [
  { name: '사각형', preview: 'rect', make: (page: Size) => single(shape('rect', ...centered(page, SHAPE, SHAPE))) },
  { name: '원', preview: 'ellipse', make: (page: Size) => single(shape('ellipse', ...centered(page, SHAPE, SHAPE))) },
  {
    name: '테두리',
    preview: 'frame',
    make: (page: Size) =>
      single(
        shape('rect', ...centered(page, FRAME.w, FRAME.h), { fill: null, stroke: color('main'), sw: DEFAULT_STROKE })
      )
  }
]
export const newLine = (page: Size) => single(line(...centered(page, LINE, 0)))
export const newIcon = (name: string, page: Size) => {
  const [x, y, size] = centered(page, ICON, ICON)
  return single(icon(name, x, y, size))
}
export function newCards(page: Size): Piece {
  const { count, ...grid } = CARDS
  const items = Array.from({ length: count }, (_, i) => ({ icon: 'Check', title: `항목 ${i + 1}`, body: '설명' }))
  const place = { ...grid, x: MARGIN, w: page.w - MARGIN * 2 }
  const { id, ...cards } = cardList({ ...place, fill: color('soft'), items })
  return { ...cards, unit: id }
}

/** at: 놓은 자리. 없으면 가운데 */
export function newImage(pic: Picture, slide: Size, at = { x: slide.w / 2, y: slide.h / 2 }) {
  const k = Math.min(1, PHOTO_BOX.w / pic.w, PHOTO_BOX.h / pic.h)
  const w = Math.round(pic.w * k)
  const h = Math.round(pic.h * k)
  const x = clamp(at.x - w / 2, 0, slide.w - w)
  const y = clamp(at.y - h / 2, 0, slide.h - h)
  return single(image(x, y, w, h, { src: pic.src }))
}
