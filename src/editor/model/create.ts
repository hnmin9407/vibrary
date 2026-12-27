/** 새 요소를 기본 모양으로 만든다 */
import { DEFAULT_SHADE_REACH, DEFAULT_ZOOM, PHOTO_CENTER, WEIGHT_BOLD, WEIGHT_NORMAL } from '../config'
import type { BackdropPhoto, El, Group, IconEl, ImageEl, LineEl, PhotoPlace, ShapeEl, Slide, TextEl } from './types'
import { color, FONT } from './theme'
import { uid } from './uid'

const base = (x: number, y: number, w: number, h: number) => ({ id: uid(), gid: null, opacity: 1, x, y, w, h })

export const text = (html: string, x: number, y: number, p: Partial<TextEl> = {}): TextEl => ({
  ...base(x, y, 400, 0),
  type: 'text',
  html,
  hug: true,
  fs: 34,
  ff: FONT.body,
  fw: WEIGHT_NORMAL,
  color: color('ink'),
  align: 'left',
  lh: 1.35,
  ls: -0.5,
  ...p
})
export const shape = (
  kind: ShapeEl['kind'],
  x: number,
  y: number,
  w: number,
  h: number,
  p: Partial<ShapeEl> = {}
): ShapeEl => ({
  ...base(x, y, w, h),
  type: 'shape',
  kind,
  fill: color('tint'),
  stroke: null,
  sw: 0,
  radius: kind === 'rect' ? 20 : 0,
  ...p
})
export const line = (x: number, y: number, w: number, h: number, p: Partial<LineEl> = {}): LineEl => ({
  ...base(x, y, w, h),
  type: 'line',
  stroke: color('main'),
  sw: 3,
  dash: false,
  ...p
})
export const image = (x: number, y: number, w: number, h: number, p: Partial<ImageEl> = {}): ImageEl => ({
  ...base(x, y, w, h),
  type: 'image',
  src: null,
  fit: 'cover',
  px: PHOTO_CENTER,
  py: PHOTO_CENTER,
  radius: 0,
  dark: 0,
  blur: 0,
  gray: false,
  ...p
})
export const icon = (name: string, x: number, y: number, size: number, p: Partial<IconEl> = {}): IconEl => ({
  ...base(x, y, size, size),
  type: 'icon',
  icon: name,
  color: color('main'),
  sw: 2,
  ...p
})

export const backdropPhoto = (src: string): BackdropPhoto & PhotoPlace => ({
  src,
  opacity: 100,
  blur: 0,
  blend: 'normal',
  px: PHOTO_CENTER,
  py: PHOTO_CENTER,
  zoom: DEFAULT_ZOOM
})
/** 적혀 있지 않은 값까지 채운 바탕 이미지 */
export const wholeBackdrop = (photo: BackdropPhoto) => ({ ...backdropPhoto(photo.src), ...photo })

/** 카드 안 요소의 자리. 카드 왼쪽 위에서 잰 거리 */
const CARD = {
  radius: 24,
  icon: { x: 34, y: 38, size: 54 },
  textX: 36,
  textXWithIcon: 116,
  title: { y: 32, fs: 36 },
  body: { y: 88, fs: 26 },
  right: 30
}
export const CARD_LIST_GAP = 24
const CARD_MIN_H = 138

/** 요소에 적혀 있지 않을 때 쓰이는 값 */
const UNWRITTEN: Record<string, unknown> = {
  zoom: DEFAULT_ZOOM,
  reach: DEFAULT_SHADE_REACH,
  blend: 'normal',
  turn: 0,
  dash: false,
  locked: false
}
export const unwritten = (key: PropertyKey) => UNWRITTEN[String(key)]

/** 처음 값이 적혀 있지 않은 요소가 돌아갈 모양 */
export function freshEl<T extends El>(el: T): T
export function freshEl(el: El): El {
  switch (el.type) {
    case 'text':
      return text('', 0, 0)
    case 'shape':
      return shape(el.kind, 0, 0, 0, 0, el.role === 'bg' ? { radius: CARD.radius } : {})
    case 'line':
      return line(0, 0, 0, 0)
    case 'image':
      return image(0, 0, 0, 0)
    case 'icon':
      return icon(el.icon, 0, 0, 0)
  }
}

interface CardListOptions {
  x: number
  y: number
  w: number
  cols: number
  cellH: number
  gap?: number
  fill?: string
  items: { icon?: string; title: string; body: string }[]
}
/** 간격이 자동으로 맞춰지는 카드 목록 */
export function cardList({ x, y, w, cols, cellH, gap = CARD_LIST_GAP, fill = color('card'), items }: CardListOptions) {
  const id = uid('g')
  const cardW = (w - gap * (cols - 1)) / cols
  const cards = items.map((item, i) => {
    const cell = { x: x + (i % cols) * (cardW + gap), y: y + Math.floor(i / cols) * (cellH + gap), w: cardW, h: cellH }
    const group: Group = { id: uid('g'), kind: 'item', name: '카드', gid: id, cell }
    const gid = group.id
    const textX = cell.x + (item.icon ? CARD.textXWithIcon : CARD.textX)
    const els: El[] = [
      shape('rect', cell.x, cell.y, cardW, cellH, { gid, fill, radius: CARD.radius, role: 'bg' }),
      ...(item.icon ? [icon(item.icon, cell.x + CARD.icon.x, cell.y + CARD.icon.y, CARD.icon.size, { gid })] : []),
      text(item.title, textX, cell.y + CARD.title.y, { gid, fs: CARD.title.fs, fw: WEIGHT_BOLD }),
      text(item.body, textX, cell.y + CARD.body.y, {
        gid,
        fs: CARD.body.fs,
        color: color('sub'),
        hug: false,
        w: cell.x + cardW - CARD.right - textX
      })
    ]
    return { group, els }
  })
  const list = { x, y, w, cellH, minH: CARD_MIN_H, cols, gap, items: cards.map(c => c.group.id) }
  const groups: Slide['groups'] = { [id]: { id, kind: 'list', name: '카드 목록', gid: null, list } }
  for (const { group } of cards) groups[group.id] = group
  return { id, groups, els: cards.flatMap(c => c.els) }
}
