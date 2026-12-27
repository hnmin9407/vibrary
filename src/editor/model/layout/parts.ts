/** 여러 레이아웃이 함께 쓰는 모양: 제목과 맺음말, 선으로 나눈 줄, 번호, 원형 사진 */
import { WEIGHT_BOLD, WEIGHT_LIGHT } from '../../config'
import type { Content, Field, Item, Photo } from '../content'
import type { Align, Rect } from '../types'
import { bottom, inset } from '../geometry'
import { color } from '../theme'
import { type Builder, type Line, type VAlign } from './builder'
import { italic } from './rich'

export const FRAME: Field[] = ['lead', 'title', 'sub', 'foot']
export const BOLD = { fw: WEIGHT_BOLD }
export const CENTER = { align: 'center' as const }
export const SUB = { color: color('sub') }
export const POINT = { color: color('mainText') }
/** 나란히 놓은 칸의 간격 */
export const COL_GAP = 22

const HEAD_MAX = 0.36
const FOOT_MAX = 130

interface HeadStyle extends Partial<Rect> {
  align?: Align
  /** 바로 아래에 사진이 있어 높이를 나누어 쓴다 */
  abovePhoto?: boolean
}
/** 소제목, 제목, 설명을 위에서부터 놓고 그 아래 끝을 돌려준다 */
export function head(b: Builder, c: Content, { align = 'center', abovePhoto, ...at }: HeadStyle = {}) {
  const { margin } = b.mood
  const box = { x: margin, y: b.top, w: b.w - margin * 2, h: b.h * HEAD_MAX, ...at }
  const lines = [
    { slot: 'lead', html: c.lead, style: b.type('item', { ...SUB, align }) },
    { slot: 'title', html: c.title, style: b.type('title', { align }) },
    { slot: 'sub', html: c.sub, style: b.type('body', { ...SUB, align }), gap: 20 }
  ]
  return abovePhoto ? b.stackAbove(box, lines, 0) : bottom(b.stack(box, lines))
}

/** 글 길이에 맞는 색 이름표. x는 정렬 기준점. 놓인 자리를 돌려준다 */
export function label(b: Builder, html: string, x: number, y: number, align: Align, max: number): Rect {
  const [padX, padY] = [40, 12]
  const style = b.type('body', { ...BOLD, ...CENTER, color: color('onMain') })
  const w = Math.min(Math.ceil(b.sizeOf(html, style).w) + padX * 2 + 2, max)
  const h = b.sizeOf(html, style, w - padX * 2).h + padY * 2
  const box = { x: align === 'center' ? x - w / 2 : x, y, w, h }
  b.rect('footBox', box, color('main'))
  b.stack(inset(box, padX, padY), [{ slot: 'foot', html, style }], 'center')
  return box
}

/** line: 굵은 한 줄, label: 색 이름표, note: 작은 덧붙임 */
type Foot = 'line' | 'label' | 'note'
/** 맺음말을 아래에 놓고 그 위쪽 끝을 돌려준다 */
function foot(b: Builder, html: string | undefined, kind: Foot) {
  const { margin: m, gap } = b.mood
  const end = b.bottom
  if (!html) return end
  if (kind === 'label') {
    const max = b.w - m * 2
    const style = b.type('body', BOLD)
    const h = b.sizeOf(html, style, max - 80).h + 24
    return label(b, html, b.w / 2, end - h, 'center', max).y - gap
  }
  const note = kind === 'note'
  const style = note ? b.type('body', SUB) : b.type('item', { ...BOLD, ...CENTER })
  const box = { x: m, y: end - FOOT_MAX, w: b.w - m * 2, h: FOOT_MAX }
  return b.stack(box, [{ slot: 'foot', html, style }], 'bottom').y - (note ? 24 : gap)
}
/** 제목과 맺음말을 놓고 그 사이의 영역을 돌려준다 */
export function frame(b: Builder, c: Content, kind: Foot = 'line', style?: HeadStyle): Rect {
  const { margin: m, gap } = b.mood
  const y = head(b, c, style) + gap
  return { x: m, y, w: b.w - m * 2, h: foot(b, c.foot, kind) - y }
}

/** 목록의 위아래를 닫는 진한 선 */
export const strongLine = (b: Builder, slot: string, x: number, y: number, w: number, stroke = color('ink')) =>
  b.line(slot, x, y, w, 0, stroke)
export const thinLine = (b: Builder, slot: string, x: number, y: number, w: number) =>
  b.line(slot, x, y, w, 0, color('line'))

/** 위아래 진한 선 사이를 옅은 선으로 나눈 줄 목록 */
export function ruled(b: Builder, area: Rect, items: Item[], render: (cell: Rect, item: Item, i: number) => void) {
  strongLine(b, 'ruleTop', area.x, area.y, area.w)
  strongLine(b, 'ruleBottom', area.x, bottom(area), area.w)
  b.list(area, items, {}, (cell, item, i) => {
    if (i) thinLine(b, 'rule', cell.x, cell.y, cell.w)
    render(cell, item, i)
  })
}

/** 가늘고 기울어진 차례 번호 */
export const numeral = (b: Builder, i: number, align: Align = 'left'): Line => ({
  slot: 'number',
  html: italic(String(i + 1)),
  style: b.type('title', { fw: WEIGHT_LIGHT, align })
})
/** 항목 이름과 설명 */
export const pair = (b: Builder, item: Item, align: Align = 'left', gap = 6): Line[] => [
  { slot: 'title', html: item.title, style: b.type('item', { ...BOLD, align }) },
  { slot: 'body', html: item.body, style: b.type('body', { ...SUB, align }), gap }
]

/** 아이콘과 그 아래 글을 한 덩어리로 칸 가운데에 놓는다 */
export function iconOver(
  b: Builder,
  cell: Rect,
  icon: string | undefined,
  { size: wanted, gap, tone = color('mainText') }: { size: number; gap: number; tone?: string },
  lines: Line[]
) {
  const size = Math.min(wanted, cell.h * 0.36)
  const above = size + gap
  const used = b.stack({ ...cell, y: cell.y + above, h: cell.h - above }, lines, 'center')
  b.icon('icon', icon, cell.x + (cell.w - size) / 2, used.y - above, size, { color: tone, sw: 1.4 })
}
/** 둘러 놓은 칸들이 지나가는 점선 원 */
export function orbit(b: Builder, area: Rect, size: number) {
  const d = Math.min(area.w, area.h) - size
  const [cx, cy] = [area.x + area.w / 2, area.y + area.h / 2]
  const box = { x: cx - d / 2, y: cy - d / 2, w: d, h: d }
  b.rect('orbit', box, null, { kind: 'ellipse', stroke: color('edge'), sw: 2, dash: true })
  return { cx, cy, d }
}
export function circle(b: Builder, slot: string, photo: Photo | undefined, cx: number, cy: number, d: number) {
  b.photo(slot, photo, { x: cx - d / 2, y: cy - d / 2, w: d, h: d }, { radius: Math.ceil(d / 2) })
}
/** 오른쪽을 채우고 왼쪽 바탕으로 스며드는 사진. 사진이 시작하는 자리를 돌려준다 */
export function sidePhoto(b: Builder, photo: Photo | undefined, h = b.floor) {
  const w = b.photoSize('w', b.w * 0.56, b.w)
  b.photo('photo', photo, { x: b.w - w, y: 0, w, h }, { fade: 'left' })
  return b.w - w
}
/** 칸의 위쪽을 채우는 사진. 그 아래 글이 들어갈 영역을 돌려준다. text는 글의 처음 높이 */
export function photoOver(b: Builder, photo: Photo | undefined, cell: Rect, text: number, gap: number): Rect {
  const h = b.photoSize('h', cell.h - text - gap, cell.h)
  b.photo('photo', photo, { ...cell, h })
  return { ...cell, y: cell.y + h + gap, h: cell.h - h - gap }
}

/** 칸을 가로로 잘라 쓴다. from과 to는 칸 폭에 대한 비율 */
export const part = (cell: Rect, from: number, to: number): Rect => ({
  ...cell,
  x: cell.x + cell.w * from,
  w: cell.w * (to - from)
})
/** 글 하나를 칸에 놓는다 */
export const put = (b: Builder, box: Rect, line: Line, valign: VAlign = 'center') => b.stack(box, [line], valign)
