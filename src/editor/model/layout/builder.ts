/** 레이아웃을 그리는 도구. 요소에 자리 이름(slot)을 붙이고 글의 크기를 재며 잠긴 채로 배치한다 */
import { PHOTO_CENTER } from '../../config'
import type { Item, LayoutRef, Photo } from '../content'
import type { El, Group, IconEl, ImageEl, LineEl, ListLayout, Rect, ShapeEl, TextEl } from '../types'
import { clamp, onCircle, round, type Size } from '../geometry'
import { icon, image, line, shape, text } from '../create'
import { color, FONT, type LogoPlace, type Picture, type Theme } from '../theme'
import type { Mood, TextStep } from '../theme/moods'
import { uid } from '../uid'
import { contentRange, logoRect, type PlacedLogo } from './logoRow'
import { ITEM, LIST_SLOT, LOGO_SLOT } from './slots'
import type { Layout } from './types'

export interface Env {
  size: Size
  theme: Theme
  mood: Mood
  /** 글이 차지하는 크기 */
  measure: (el: TextEl) => Size
  /** 예전 형식의 작업을 옮길 때 쓰는, 그때의 로고 자리 */
  logoAt?: (layout: Layout) => LogoPlace
}
export interface Built {
  bg: string
  bgTo?: string
  els: El[]
  groups: Record<string, Group>
  /** 끝까지 줄여도 글이 칸을 넘친다 */
  tight: boolean
  /** 사진이 레이아웃이 정한 크기보다 실제로 커진 만큼 */
  photo: Size
}
type TextStyle = Partial<TextEl> & { fs: number }
/** 위아래로 쌓는 글. gap은 바로 앞 글과의 간격 */
export interface Line {
  slot: string
  html?: string
  style: TextStyle
  gap?: number
}
type Render = (cell: Rect, item: Item, index: number) => void
export type VAlign = 'top' | 'center' | 'bottom'

/** 글이 넘치면 가장 작은 글이 이 크기가 될 때까지 줄인다 */
const MIN_FONT = 18
const SHRINK = 0.95
const EMPTY_PHOTO: Photo = { src: null, px: PHOTO_CENTER, py: PHOTO_CENTER }
const MIN_CELL = 90
const MIN_PHOTO = 60
/** 글과 나누어 쓰는 공간에서 사진이 차지할 수 있는 비율 */
const PHOTO_SHARE = 0.85

const tidy = ({ x, y, w, h }: Rect): Rect => ({ x: round(x), y: round(y), w: round(w), h: round(h) })

/** 레이아웃이 긋는 선의 굵기 */
export const LINE_WIDTH = 2

export class Builder {
  bg = color('paper')
  bgTo?: string
  readonly els: El[] = []
  readonly groups: Record<string, Group> = {}
  readonly w: number
  readonly h: number
  readonly mood: Mood
  private gid: string | null = null
  private tight = false
  private readonly grown: Size = { w: 0, h: 0 }
  /** 내용이 시작하는 높이와 끝나는 높이 */
  readonly top: number
  readonly bottom: number
  /** 끝까지 채우는 사진과 면이 시작하고 끝나는 높이 */
  readonly ceil: number
  readonly floor: number
  readonly logoAt: Rect | null
  private readonly picture: Picture | null
  /** 목록 안에서 같은 자리의 글을 같은 비율로 줄이려고 적어 두는 가장 작은 비율 */
  private scales: Map<string, number> | null = null

  constructor(
    private readonly env: Env,
    private readonly ref: LayoutRef,
    private readonly logoStyle: PlacedLogo
  ) {
    this.w = env.size.w
    this.h = env.size.h
    this.mood = env.mood
    this.picture = ref.logo ?? env.theme.logo
    const range = contentRange(env.size, env.mood, this.picture, logoStyle)
    this.top = range.top
    this.bottom = range.bottom
    this.ceil = range.ceil
    this.floor = range.floor
    this.logoAt = this.picture && logoRect(env.size, env.mood, this.picture, logoStyle)
  }
  private add(slot: string, el: El) {
    // 아이콘은 내용이라 다시 배치해도 지금 것이 남으므로, 처음 놓은 것을 적어 둔다
    const made = el.type === 'icon' ? { icon: el.icon } : undefined
    this.els.push({
      ...el,
      ...tidy(el),
      locked: slot !== LOGO_SLOT || !this.isFreeLogo,
      gid: this.gid,
      slot: this.gid ? ITEM + slot : slot,
      made
    })
  }

  rect(slot: string, r: Rect, fill: string | null, style: Partial<ShapeEl> = {}) {
    this.add(slot, shape(style.kind ?? 'rect', r.x, r.y, r.w, r.h, { fill, radius: 0, ...style }))
  }
  line(slot: string, x: number, y: number, w: number, h: number, stroke: string, style: Partial<LineEl> = {}) {
    this.add(slot, line(x, y, w, h, { stroke, sw: LINE_WIDTH, ...style }))
  }
  icon(slot: string, name: string | undefined, x: number, y: number, size: number, style: Partial<IconEl>) {
    if (name) this.add(slot, icon(name, x, y, size, style))
  }
  photo(slot: string, photo: Photo | undefined, r: Rect, style: Partial<ImageEl> = {}) {
    this.add(slot, image(r.x, r.y, r.w, r.h, { ...(photo ?? EMPTY_PHOTO), ...style }))
  }

  /** 직접 바꾼 크기를 더한 사진의 폭이나 높이. room은 글과 나누어 쓰는 공간 */
  photoSize(side: 'w' | 'h', base: number, room: number) {
    const wanted = base + (this.ref.photo?.[side] ?? 0)
    const size = clamp(wanted, Math.min(MIN_PHOTO, base), Math.max(room * PHOTO_SHARE, base))
    this.grown[side] = round(size - base)
    return size
  }

  /** 이 슬라이드에만 넣었거나 위에 얹은 로고는 바로 끌어서 옮길 수 있게 잠그지 않는다 */
  private get isFreeLogo() {
    return !!this.ref.logo || this.logoStyle.flow === 'over'
  }
  private logo() {
    if (!this.picture || !this.logoAt) return
    const { tone: logoTone, opacity } = this.logoStyle
    this.photo(LOGO_SLOT, { ...EMPTY_PHOTO, src: this.picture.src }, this.logoAt, {
      logo: true,
      logoTone,
      opacity: opacity / 100,
      fit: 'contain'
    })
  }

  /** 무드가 정한 네 단계 글씨 */
  type(step: TextStep, style: Partial<TextEl> = {}): TextStyle {
    const { fs, fw, lh, ls } = this.mood.text[step]
    const ff = step === 'cover' || step === 'title' ? FONT.title : FONT.body
    return { fs, fw, lh, ls: Math.round(fs * ls * 10) / 10, ff, color: color('ink'), ...style }
  }
  /** 글이 차지하는 크기. w를 주지 않으면 줄을 바꾸지 않는다 */
  sizeOf(html: string, style: TextStyle, w?: number): Size {
    return this.env.measure(text(html, 0, 0, w === undefined ? style : { ...style, hug: false, w }))
  }

  /** 칸에 들어갈 때까지 글들을 같은 비율로 줄인 모습 */
  private shrink(box: Rect, shown: Line[], start: number) {
    const make = (scale: number) => {
      let height = 0
      const els = shown.map(({ html, style, gap = 0 }, i) => {
        const fs = Math.round(style.fs * scale)
        const el = text(html!, box.x, 0, {
          ...style,
          fs,
          ls: (style.ls ?? 0) * scale,
          hug: false,
          w: Math.round(box.w)
        })
        const size = this.env.measure(el)
        const y = height + (i ? gap * scale : 0)
        height = y + size.h
        return { el, y, wide: size.w }
      })
      return { els, height, fits: height <= box.h + 1 && els.every(e => e.wide <= box.w + 2) }
    }
    const smallest = MIN_FONT / Math.min(...shown.map(l => l.style.fs))
    let scale = start
    let made = make(scale)
    while (!made.fits && scale * SHRINK >= smallest) made = make((scale *= SHRINK))
    return { ...made, scale }
  }
  /** 글들을 칸 안에 쌓는다. 넘치면 모두 같은 비율로 줄인다. 차지한 영역을 돌려준다 */
  stack(box: Rect, lines: Line[], valign: VAlign = 'top'): Rect {
    const shown = lines.filter(l => l.html)
    if (!shown.length) return { ...box, h: 0 }
    const key = shown[0].slot
    const made = this.shrink(box, shown, this.scales?.get(key) ?? 1)
    if (!made.fits) this.tight = true
    this.scales?.set(key, made.scale)
    const room = Math.max(0, box.h - made.height)
    const top = box.y + (valign === 'top' ? 0 : valign === 'center' ? room / 2 : room)
    made.els.forEach(({ el, y }, i) => this.add(shown[i].slot, { ...el, y: Math.round(top + y) }))
    return { x: box.x, y: top, w: box.w, h: made.height }
  }

  /** 아래 사진과 높이를 나누어 쓰는 글. 사진이 시작하는 높이를 돌려준다 */
  stackAbove(box: Rect, lines: Line[], gap: number) {
    const shown = lines.filter(l => l.html)
    const height = shown.length ? this.shrink(box, shown, 1).height : 0
    const room = this.h - box.y
    const y = this.h - this.photoSize('h', room - height - gap, room)
    this.stack({ ...box, h: y - gap - box.y }, lines)
    return y
  }

  /** 한 줄에 놓는 개수. 직접 정하지 않았으면 most까지 놓되, 네 개는 두 줄로 나누어 하나만 남지 않게 한다 */
  cols(most: number, { length }: Item[]) {
    return this.ref.cols ?? (length === 4 ? 2 : Math.min(most, length))
  }
  /** 같은 간격으로 놓이는 항목들. 각 칸은 render가 그린다 */
  list(area: Rect, items: Item[], { cols = 1, gap: wanted = 0 }: { cols?: number; gap?: number }, render: Render) {
    const gap = this.ref.gap ?? wanted
    const rows = Math.ceil(items.length / cols)
    const w = (area.w - gap * (cols - 1)) / cols
    const h = Math.max(0, (area.h - gap * (rows - 1)) / rows)
    const cells = items.map((_, i) => ({
      x: area.x + (i % cols) * (w + gap),
      y: area.y + Math.floor(i / cols) * (h + gap),
      w,
      h
    }))
    this.place(area, items, cells, { cellH: h, cols, gap }, render)
  }
  /** 원을 따라 둘러 놓는 항목들. size는 칸의 크기, start는 첫 항목의 각도 */
  ring(area: Rect, items: Item[], { size, start }: { size: number; start: number }, render: Render) {
    const r = (Math.min(area.w, area.h) - size) / 2
    const cells = items.map((_, i) => {
      const [x, y] = onCircle(area, r, start + (360 / items.length) * i)
      return { x: x - size / 2, y: y - size / 2, w: size, h: size }
    })
    this.place(area, items, cells, { cellH: size, cols: 1, gap: 0, free: true }, render)
  }
  private place(
    area: Rect,
    items: Item[],
    cells: Rect[],
    layout: Pick<ListLayout, 'cellH' | 'cols' | 'gap' | 'free'>,
    render: Render
  ) {
    if (!items.length) return
    const id = uid('g')
    const ids = items.map(() => uid('g'))
    const draw = () =>
      items.forEach((item, i) => {
        const cell = tidy(cells[i])
        this.groups[ids[i]] = { id: ids[i], kind: 'item', name: '카드', gid: id, cell }
        this.gid = ids[i]
        render(cell, item, i)
        this.gid = null
      })
    // 한 항목의 글이 길어 줄었으면, 모든 항목이 같은 크기가 되게 다시 그린다
    const start = this.els.length
    this.scales = new Map()
    draw()
    if ([...this.scales.values()].some(scale => scale < 1)) {
      this.els.length = start
      draw()
    }
    this.scales = null
    const { x, y, w } = tidy(area)
    const cellH = round(layout.cellH)
    const list = { ...layout, x, y, w, cellH, minH: Math.min(cellH, MIN_CELL), items: ids }
    this.groups[id] = { id, kind: 'list', name: '카드 목록', gid: null, slot: LIST_SLOT, list }
  }
  result(): Built {
    this.logo()
    return { bg: this.bg, bgTo: this.bgTo, els: this.els, groups: this.groups, tight: this.tight, photo: this.grown }
  }
}
