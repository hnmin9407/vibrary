/** 슬라이드 끝까지 뻗는 1px 선으로 칸을 나누는 배치가 함께 쓰는 모양 */
import { WEIGHT_LIGHT } from '../../../config'
import type { Content, Item, Photo } from '../../content'
import type { Rect } from '../../types'
import { bottom, right } from '../../geometry'
import { color } from '../../theme'
import type { Builder, Line } from '../builder'
import { BOLD, head, SUB } from '../parts'

/** 칸 안쪽의 여백 */
export const PAD = 30
const HAIR = { sw: 1 }
/** 1px 선이 두 줄의 화소에 걸치지 않게 한다 */
const crisp = (at: number) => Math.floor(at) + 0.5
export const rowRule = (b: Builder, slot: string, y: number, x = 0, w = b.w - x) =>
  b.line(slot, x, crisp(y), w, 0, color('line'), HAIR)
export const colRule = (b: Builder, slot: string, x: number, y = 0, h = b.floor - y) =>
  b.line(slot, crisp(x), y, 0, h, color('line'), HAIR)

/** 앞 칸과 윗줄 사이의 선 */
export function dividers(b: Builder, cell: Rect, i: number, cols: number) {
  if (i % cols) colRule(b, 'divider', cell.x, cell.y, cell.h)
  if (i >= cols) rowRule(b, 'rule', cell.y, cell.x, cell.w)
}
/** 빈틈없이 맞닿고 선으로 나뉜 칸 */
export function cells(
  b: Builder,
  area: Rect,
  items: Item[],
  cols: number,
  render: (cell: Rect, item: Item, i: number) => void
) {
  b.list(area, items, { cols }, (cell, item, i) => {
    render(cell, item, i)
    dividers(b, cell, i, cols)
  })
}

/** 왼쪽에 맞춘 소제목, 제목, 설명. 아래 여백까지 더한 끝을 돌려준다 */
export const headline = (b: Builder, c: Content, at: Partial<Rect> = {}) =>
  Math.round(head(b, c, { align: 'left', ...at }) + b.mood.gap)

const FOOT_PAD = 28
/** 맺음말이 놓이는 아래 칸. 그 위쪽 끝을 돌려준다 */
export function footRow(b: Builder, html: string | undefined, w = b.w) {
  if (!html) return b.floor
  const style = b.type('body', BOLD)
  const box = { x: b.mood.margin, w: w - b.mood.margin - PAD }
  const h = Math.min(b.sizeOf(html, style, box.w).h, b.h * 0.12)
  const y = b.floor - h - FOOT_PAD * 2
  b.stack({ ...box, y: y + FOOT_PAD, h }, [{ slot: 'foot', html, style }], 'center')
  rowRule(b, 'footRule', y, 0, w)
  return y
}
/** 위에 제목 칸, 아래에 맺음말 칸을 두고 그 사이의 영역을 돌려준다. 좌우는 슬라이드 끝까지다 */
export function open(b: Builder, c: Content): Rect {
  const y = headline(b, c)
  rowRule(b, 'headRule', y)
  return { x: 0, y, w: b.w, h: footRow(b, c.foot) - y }
}
/** 왼쪽 단에 제목과 맺음말을 두고 오른쪽 영역을 돌려준다 */
export function leftColumn(b: Builder, c: Content, share: number): Rect {
  const { margin: m, gap } = b.mood
  const x = Math.round(b.w * share)
  const box = { x: m, w: x - m - PAD }
  const top = b.top + (b.ceil && gap)
  const y = headline(b, c, { ...box, y: top, h: (b.bottom - top) * (c.foot ? 0.72 : 1) })
  const foot = { ...box, y, h: b.floor - gap - y }
  b.stack(foot, [{ slot: 'foot', html: c.foot, style: b.type('body') }], 'bottom')
  colRule(b, 'column', x, b.ceil)
  if (b.ceil) rowRule(b, 'logoRule', b.ceil)
  return { x, y: b.ceil, w: b.w - x, h: b.floor - b.ceil }
}

/** 칸의 위나 아래를 채우는 사진. 글이 들어갈 나머지 영역을 돌려준다. text는 글의 처음 높이 */
export function photoCell(
  b: Builder,
  photo: Photo | undefined,
  cell: Rect,
  side: 'top' | 'bottom',
  text: number
): Rect {
  const h = b.photoSize('h', cell.h - Math.min(text, cell.h * 0.6), cell.h)
  const up = side === 'top'
  const y = up ? cell.y : bottom(cell) - h
  b.photo('photo', photo, { ...cell, y, h })
  rowRule(b, 'photoRule', up ? y + h : y, cell.x, cell.w)
  return { ...cell, y: up ? y + h : cell.y, h: cell.h - h }
}
/** 이보다 넓은 칸은 슬라이드의 좌우 여백과 같은 여백을 쓴다 */
const WIDE = 400
/** 칸에서 여백을 뺀 글의 영역. 슬라이드 왼쪽 끝에 닿은 칸은 제목과 시작을 맞춘다 */
export function textIn(b: Builder, cell: Rect, padY = PAD): Rect {
  const x = cell.x + (cell.x < 1 || cell.w >= WIDE ? b.mood.margin : PAD)
  return { x, y: cell.y + padY, w: right(cell) - x - PAD / 2, h: cell.h - padY * 2 }
}
/** 이보다 낮은 칸은 아이콘 옆에 글을 놓는다 */
const LOW = 220
/** 칸의 왼쪽 위에 아이콘, 왼쪽 아래에 글 */
export function iconCell(b: Builder, cell: Rect, item: Item, lines: Line[]) {
  const box = textIn(b, cell, cell.h < LOW ? 10 : PAD + 8)
  const style = { color: color('ink'), sw: 1 }
  if (cell.h < LOW) {
    const size = Math.min(48, box.h * 0.6)
    b.icon('icon', item.icon, box.x, box.y + (box.h - size) / 2, size, style)
    b.stack({ ...box, x: box.x + size + 18, w: box.w - size - 18 }, lines, 'center')
    return
  }
  const size = Math.min(80, box.h * 0.34)
  b.icon('icon', item.icon, box.x, box.y, size, style)
  b.stack({ ...box, y: box.y + size + 12, h: box.h - size - 12 }, lines, 'bottom')
}
/** 가는 차례 번호 */
export const numeral = (b: Builder, i: number): Line => ({
  slot: 'number',
  html: String(i + 1),
  style: b.type('title', { fw: WEIGHT_LIGHT })
})
/** 연한 이름과 진한 값 */
export const keyed = (b: Builder, key: string, name: string | undefined, slot: string, value: string | undefined) => [
  { slot: key, html: name, style: b.type('body', SUB) },
  { slot, html: value, style: b.type('item', BOLD), gap: 4 }
]
