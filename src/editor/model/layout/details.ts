/** 비교와 정보 */
import { WEIGHT_LIGHT } from '../../config'
import { color } from '../theme'
import { bottom, inset } from '../geometry'
import {
  BOLD,
  CENTER,
  circle,
  COL_GAP,
  FRAME,
  frame,
  strongLine,
  pair,
  part,
  photoOver,
  POINT,
  put,
  SUB,
  thinLine
} from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const summary: Layout = {
  id: 'summary',
  name: '바둑판 아이콘 카드',
  group: '카드와 아이콘',
  fields: FRAME,
  items: { fields: ['icon', 'title', 'body'], max: 6, grid: true },
  sample: prompts(
    ['lead', 'title'],
    [{ icon: 'Clock' }, { icon: 'Syringe' }, { icon: 'CalendarDays' }, { icon: 'Sparkles' }]
  ),
  build(b, c) {
    b.list(frame(b, c), c.items, { cols: b.cols(2, c.items), gap: COL_GAP }, (cell, item) => {
      b.rect('card', cell, color('soft'), { role: 'bg' })
      const d = Math.min(88, cell.h * 0.32)
      const [icon, gap] = [d * 0.55, d * 0.25]
      const lines = [
        { slot: 'title', html: item.title, style: b.type('body', { ...SUB, ...CENTER }) },
        { slot: 'body', html: item.body, style: b.type('item', { ...BOLD, ...CENTER }) }
      ]
      const box = inset(cell, 16)
      const used = b.stack({ ...box, y: box.y + d + gap, h: box.h - d - gap }, lines, 'center')
      const [x, y] = [cell.x + (cell.w - d) / 2, used.y - d - gap]
      b.rect('disc', { x, y, w: d, h: d }, color('main'), { kind: 'ellipse' })
      const pad = (d - icon) / 2
      b.icon('icon', item.icon, x + pad, y + pad, icon, { color: color('onMain'), sw: 1.5 })
    })
  }
}

const schedule: Layout = {
  id: 'schedule',
  name: '가로 이음선, 아래 카드',
  group: '이어진 그림',
  fields: FRAME,
  items: { fields: ['title', 'body', 'extra'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], 3),
  build(b, c) {
    const area = frame(b, c)
    const [name, dot] = [90, 32]
    const line = area.y + name + 24
    strongLine(b, 'path', area.x, line, area.w, color('main'))
    b.list(area, c.items, { cols: c.items.length, gap: COL_GAP }, (cell, item) => {
      const title = b.type('item', { ...BOLD, ...CENTER })
      put(b, { ...cell, h: name }, { slot: 'title', html: item.title, style: title })
      const at = { x: cell.x + (cell.w - dot) / 2, y: line - dot / 2, w: dot, h: dot }
      b.rect('dot', at, color('main'), { kind: 'ellipse' })
      const top = line + 56
      const card = { ...cell, y: top, h: bottom(cell) - top }
      b.rect('card', card, color('soft'), { role: 'bg' })
      const lines = [
        { slot: 'body', html: item.body, style: b.type('item', { ...BOLD, ...CENTER, ...POINT }) },
        { slot: 'extra', html: item.extra, style: b.type('body', { ...SUB, ...CENTER }), gap: 14 }
      ]
      b.stack(inset(card, 14, 20), lines, 'center')
    })
  }
}

const versus: Layout = {
  id: 'versus',
  name: '원형 사진 두 장, 비교 줄',
  group: '사진 여러 장',
  photoEdges: 'square',
  fields: [...FRAME, 'headA', 'headB', 'photo', 'photoB'],
  items: { fields: ['title', 'body', 'extra'], max: 5, cells: true },
  sample: prompts(['lead', 'title', 'headA', 'headB'], 3),
  build(b, c) {
    b.bgTo = color('fade')
    const area = frame(b, c, 'note')
    const [left, middle, right] = [part(area, 0, 0.42), part(area, 0.42, 0.58), part(area, 0.58, 1)]
    const d = b.photoSize('w', Math.min(area.h * 0.43, 380), Math.min(area.h, left.w))
    const row = (area.h - d - 40) / (c.items.length + 1)
    circle(b, 'photo', c.photo, left.x + left.w / 2, area.y + d / 2, d)
    circle(b, 'photoB', c.photoB, right.x + right.w / 2, area.y + d / 2, d)
    put(b, { ...middle, h: d }, { slot: 'versus', html: 'VS', style: b.type('title', { fw: WEIGHT_LIGHT, ...CENTER }) })
    const top = area.y + d + 40
    strongLine(b, 'ruleTop', area.x, top, area.w)
    const name = b.type('body', { ...BOLD, ...CENTER, ...POINT })
    put(b, { ...left, y: top, h: row }, { slot: 'headA', html: c.headA, style: name })
    put(b, { ...right, y: top, h: row }, { slot: 'headB', html: c.headB, style: name })
    strongLine(b, 'ruleBottom', area.x, bottom(area), area.w)
    b.list({ ...area, y: top + row, h: row * c.items.length }, c.items, {}, (cell, item) => {
      thinLine(b, 'rule', cell.x, cell.y, cell.w)
      const value = b.type('body', CENTER)
      const key = b.type('body', { ...SUB, ...CENTER })
      put(b, inset({ ...cell, x: left.x, w: left.w }, 6, 4), { slot: 'body', html: item.body, style: value })
      put(b, inset({ ...cell, x: middle.x, w: middle.w }, 6, 4), { slot: 'title', html: item.title, style: key })
      put(b, inset({ ...cell, x: right.x, w: right.w }, 6, 4), { slot: 'extra', html: item.extra, style: value })
    })
  }
}

const types: Layout = {
  id: 'types',
  name: '나란한 큰 사진',
  group: '사진 여러 장',
  photoEdges: ['s'],
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 3 },
  sample: prompts(['lead', 'title'], 2),
  build(b, c) {
    b.bgTo = color('fade')
    b.list(frame(b, c), c.items, { cols: c.items.length, gap: COL_GAP }, (cell, item) => {
      const text = photoOver(b, item.photo, cell, Math.min(190, cell.h * 0.5), 28)
      b.stack(text, pair(b, item, 'center'))
    })
  }
}

const HEADS = ['headA', 'headB', 'headC'] as const
const CELLS = ['body', 'extra', 'more'] as const
const table: Layout = {
  id: 'table',
  name: '여러 칸 표',
  group: '목록과 표',
  fields: [...FRAME, ...HEADS],
  items: { fields: ['title', ...CELLS], max: 8, cells: true },
  sample: prompts(['lead', 'title', 'foot', 'headA', 'headB', 'headC'], 5),
  build(b, c) {
    const area = frame(b, c, 'note')
    const row = area.h / (c.items.length + 1)
    const band = { ...area, h: row }
    const first = 0.23
    const column = (box: typeof area, i: number) => {
      const w = (1 - first) / CELLS.length
      return inset(part(box, first + w * i, first + w * (i + 1)), 8, 4)
    }
    b.rect('band', band, color('tint'))
    const name = b.type('body', { ...BOLD, ...CENTER, ...POINT })
    HEADS.forEach((slot, i) => put(b, column(band, i), { slot, html: c[slot], style: name }))
    strongLine(b, 'ruleTop', area.x, area.y, area.w)
    strongLine(b, 'ruleBottom', area.x, bottom(area), area.w)
    b.list({ ...area, y: area.y + row, h: area.h - row }, c.items, {}, (cell, item, i) => {
      if (i) thinLine(b, 'rule', cell.x, cell.y, cell.w)
      const key = b.type('body', { ...BOLD, ...CENTER })
      put(b, inset(part(cell, 0, first), 8, 4), { slot: 'title', html: item.title, style: key })
      CELLS.forEach((slot, k) => put(b, column(cell, k), { slot, html: item[slot], style: b.type('body', CENTER) }))
    })
  }
}
export const DETAILS = [summary, schedule, versus, types, table]
