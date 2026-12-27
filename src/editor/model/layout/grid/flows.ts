/** 순서, 이음선, 표, 마무리 */
import { WEIGHT_LIGHT } from '../../../config'
import { bottom, clamp, inset, onCircle, right } from '../../geometry'
import { color } from '../../theme'
import { BOLD, CENTER, head, pair, part, POINT, put, SUB } from '../parts'
import type { Plan } from '../types'
import {
  cells,
  colRule,
  dividers,
  footRow,
  iconCell,
  leftColumn,
  numeral,
  open,
  PAD,
  photoCell,
  rowRule,
  textIn
} from './parts'

const steps: Plan = {
  name: '계단처럼 내려가는 칸',
  build(b, c) {
    const area = open(b, c)
    const count = c.items.length
    const drop = Math.min(76, Math.max(0, area.h - 330) / Math.max(1, count - 1))
    b.list(area, c.items, { cols: count }, (cell, item, i) => {
      const y = cell.y + drop * i
      const box = { x: cell.x + PAD - 4, y: y + 18, w: cell.w - PAD - 4, h: bottom(cell) - y - 30 }
      b.stack(box, [numeral(b, i), ...pair(b, item)])
      if (!i) return
      colRule(b, 'divider', cell.x, y, bottom(cell) - y)
      rowRule(b, 'rule', y, cell.x)
    })
  }
}

const HEADS = ['headA', 'headB', 'headC'] as const
const CELLS = ['body', 'extra', 'more'] as const
const table: Plan = {
  name: '끝까지 채운 표',
  build(b, c) {
    const area = open(b, c)
    const row = area.h / (c.items.length + 1)
    const first = 0.25
    const column = (box: typeof area, i: number) => {
      const w = (1 - first) / CELLS.length
      return textIn(b, part(box, first + w * i, first + w * (i + 1)), 4)
    }
    HEADS.forEach((slot, i) =>
      put(b, column({ ...area, h: row }, i), { slot, html: c[slot], style: b.type('item', BOLD) })
    )
    rowRule(b, 'nameRule', area.y + row)
    cells(b, { ...area, y: area.y + row, h: area.h - row }, c.items, 1, (cell, item) => {
      put(b, textIn(b, part(cell, 0, first), 4), { slot: 'title', html: item.title, style: b.type('body', SUB) })
      CELLS.forEach((slot, i) => put(b, column(cell, i), { slot, html: item[slot], style: b.type('body') }))
    })
    HEADS.forEach((slot, i) => colRule(b, `${slot}Rule`, column(area, i).x - PAD, area.y, area.h))
  }
}

const CENTER_PHOTO = 0.42
const around: Plan = {
  name: '가운데 긴 사진, 양옆 아이콘 칸',
  build(b, c) {
    const area = open(b, c)
    const side = (b.w * (1 - CENTER_PHOTO)) / 2
    b.photo('photo', c.photo, { ...area, x: side, w: b.w - side * 2 })
    b.list(area, c.items, { cols: 2 }, (cell, item, i) => {
      const box = { ...cell, x: i % 2 ? b.w - side : 0, w: side }
      iconCell(b, box, item, [{ slot: 'title', html: item.title, style: b.type('item', BOLD) }])
      if (i > 1) rowRule(b, 'rule', cell.y, box.x, side)
    })
    colRule(b, 'columnA', side, area.y, area.h)
    colRule(b, 'columnB', b.w - side, area.y, area.h)
  }
}

const reasons: Plan = {
  name: '네 칸이 만나는 가운데 사진',
  build(b, c) {
    const area = open(b, c)
    const d = Math.min(b.w * 0.4, area.h * 0.52)
    const photo = { x: (b.w - d) / 2, y: area.y + (area.h - d) / 2, w: d, h: d }
    cells(b, area, c.items, 2, (cell, item, i) => {
      const left = i % 2 === 0
      const x = left ? b.mood.margin : right(photo) + PAD
      const w = left ? photo.x - x - PAD / 2 : b.w - x - PAD / 2
      b.stack({ x, y: cell.y + PAD, w, h: cell.h - PAD * 2 }, pair(b, item), i < 2 ? 'top' : 'bottom')
    })
    b.photo('photo', c.photo, photo)
  }
}

const cycle: Plan = {
  name: '얇은 원을 도는 순환',
  build(b, c) {
    const y = head(b, c, { align: 'left' }) + b.mood.gap
    rowRule(b, 'headRule', y)
    const area = inset({ x: 0, y, w: b.w, h: b.floor - y }, 0, PAD - 6)
    const size = clamp(area.h * 0.25, 130, 190)
    const d = Math.min(area.w, area.h) - size
    const [cx, cy] = [area.x + area.w / 2, area.y + area.h / 2]
    const ring = { x: cx - d / 2, y: cy - d / 2, w: d, h: d }
    b.rect('orbit', ring, null, { kind: 'ellipse', stroke: color('line'), sw: 1 })
    const step = 360 / c.items.length
    b.ring(area, c.items, { size, start: -90 }, (cell, item, i) => {
      const tone = color(i ? 'ink' : 'mainText')
      b.rect('card', cell, color('paper'), { role: 'bg', kind: 'ellipse' })
      const icon = size * 0.42
      b.icon('icon', item.icon, cell.x + (size - icon) / 2, cell.y + size * 0.12, icon, { color: tone, sw: 1 })
      const text = { x: cell.x - 10, y: cell.y + size * 0.58, w: size + 20, h: size * 0.38 }
      put(b, text, { slot: 'title', html: item.title, style: b.type('body', { ...BOLD, ...CENTER, color: tone }) })
      const degree = -90 + step * (i + 0.5)
      const [x, y] = onCircle(area, d / 2, degree)
      const turn = Math.round(degree + 90)
      b.icon('arrow', 'ChevronRight', x - 18, y - 18, 36, { color: color('sub'), sw: 1.2, turn })
    })
    const w = Math.max(120, d - size * 1.3)
    put(b, { x: cx - w / 2, y: cy - w / 2, w, h: w }, { slot: 'foot', html: c.foot, style: b.type('body', CENTER) })
  }
}

const stages: Plan = {
  name: '점점 높아지는 맞붙은 사진',
  build(b, c) {
    const count = c.items.length
    const text = 170
    cells(b, open(b, c), c.items, count, (cell, item, i) => {
      const full = cell.h - text
      const h = full * (0.52 + (0.48 * i) / Math.max(1, count - 1))
      const y = bottom(cell) - h
      b.photo('photo', item.photo, { ...cell, y, h })
      rowRule(b, 'photoRule', y, cell.x, cell.w)
      b.stack(textIn(b, { ...cell, y: y - text, h: text }, 18), pair(b, item), 'bottom')
    })
  }
}

const journey: Plan = {
  name: '왼쪽 제목 단, 오른쪽 사진 줄',
  photoEdges: ['e'],
  build(b, c) {
    cells(b, leftColumn(b, { ...c, foot: '' }, 0.4), c.items, 1, (cell, item, i) => {
      const w = b.photoSize('w', Math.min(230, cell.h), cell.w)
      b.photo('photo', item.photo, { ...cell, w })
      colRule(b, 'photoRule', cell.x + w, cell.y, cell.h)
      const step = { slot: 'step', html: `STEP ${i + 1}`, style: b.type('body', POINT) }
      const text = textIn(b, { ...cell, x: cell.x + w, w: cell.w - w }, 10)
      b.stack(text, [step, ...pair(b, item, 'left', 2)], 'center')
    })
  }
}

const principle: Plan = {
  name: '화살표로 이은 맞붙은 사진',
  photoEdges: ['s'],
  build(b, c) {
    const cols = c.items.length
    b.list(open(b, c), c.items, { cols }, (cell, item, i) => {
      const text = photoCell(b, item.photo, cell, 'top', 200)
      b.stack(textIn(b, text, 24), pair(b, item), 'center')
      dividers(b, cell, i, cols)
      if (!i) return
      const [d, y] = [64, (cell.y + text.y) / 2]
      b.rect('arrowDisc', { x: cell.x - d / 2, y: y - d / 2, w: d, h: d }, color('paper'), { kind: 'ellipse' })
      b.icon('arrow', 'ChevronRight', cell.x - 18, y - 18, 36, { color: color('ink'), sw: 1.4 })
    })
  }
}

const schedule: Plan = {
  name: '가로 이음선, 아래 나란한 칸',
  build(b, c) {
    const area = open(b, c)
    const name = Math.min(120, area.h * 0.24)
    const y = area.y + name
    cells(b, area, c.items, c.items.length, (cell, item) => {
      put(b, textIn(b, { ...cell, h: name }, 8), { slot: 'title', html: item.title, style: b.type('item', BOLD) })
      const text = textIn(b, { ...cell, y: y + 20, h: bottom(cell) - y - 20 }, PAD)
      const body = { slot: 'body', html: item.body, style: b.type('title', { fw: WEIGHT_LIGHT }) }
      b.stack({ ...text, h: text.h * 0.5 }, [body])
      const extra = { slot: 'extra', html: item.extra, style: b.type('body', SUB) }
      put(b, { ...text, y: text.y + text.h * 0.5, h: text.h * 0.5 }, extra, 'bottom')
      b.rect('dot', { x: text.x, y: y - 8, w: 16, h: 16 }, color('main'), { kind: 'ellipse' })
    })
    rowRule(b, 'path', y)
  }
}

const recovery: Plan = {
  name: '왼쪽 제목 단, 이음선 위의 점',
  build(b, c) {
    cells(b, leftColumn(b, c, 0.435), c.items, 1, (cell, item, i) => {
      const y = cell.y + cell.h / 2
      const last = i === c.items.length - 1
      const dot = { x: cell.x - 10, y: y - 10, w: 20, h: 20 }
      const style = last ? {} : { stroke: color('main'), sw: 2 }
      b.rect('dot', dot, color(last ? 'main' : 'paper'), { kind: 'ellipse', ...style })
      b.stack(
        textIn(b, cell, 10),
        [
          { slot: 'title', html: item.title, style: b.type('body', POINT) },
          { slot: 'body', html: item.body, style: b.type('item', BOLD) },
          { slot: 'extra', html: item.extra, style: b.type('body', SUB), gap: 4 }
        ],
        'center'
      )
    })
  }
}

const ending: Plan = {
  name: '위 제목, 바닥에 붙은 아이콘 줄',
  logo: 'topLeft',
  build(b, c) {
    const end = footRow(b, c.foot)
    const y = head(b, c, { align: 'left', y: b.top + b.mood.gap }) + b.mood.gap
    const h = Math.min(end - y, c.items.length * 150)
    const area = { x: 0, y: end - h, w: b.w, h }
    rowRule(b, 'listRule', area.y)
    const split = 0.84
    cells(b, area, c.items, 1, (cell, item) => {
      put(b, textIn(b, part(cell, 0, split), 8), { slot: 'title', html: item.title, style: b.type('item') })
      colRule(b, 'iconRule', cell.w * split, cell.y, cell.h)
      const size = Math.min(64, cell.h * 0.5)
      const x = cell.w * split + (cell.w * (1 - split) - size) / 2
      b.icon('icon', item.icon, x, cell.y + (cell.h - size) / 2, size, { color: color('mainText'), sw: 1 })
    })
  }
}
export const FLOWS = {
  steps,
  table,
  around,
  reasons,
  cycle,
  stages,
  journey,
  principle,
  schedule,
  recovery,
  'end-summary': ending
}
