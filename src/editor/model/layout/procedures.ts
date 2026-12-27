/** 시술: 정의와 과정 */
import { color } from '../theme'
import { bottom, inset, right } from '../geometry'
import {
  BOLD,
  CENTER,
  circle,
  COL_GAP,
  FRAME,
  frame,
  head,
  numeral,
  pair,
  part,
  photoOver,
  POINT,
  put,
  ruled,
  SUB,
  thinLine
} from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const about: Layout = {
  id: 'about',
  name: '왼쪽 아래 사진, 오른쪽 글',
  group: '사진 한 장',
  photoEdges: ['n', 'e'],
  fields: [...FRAME, 'photo'],
  items: { fields: ['title'], max: 8 },
  sample: prompts(['lead', 'title', 'sub', 'foot'], 4),
  build(b, c) {
    const { margin: m, edge, gap } = b.mood
    const y = head(b, c, { abovePhoto: true }) + gap
    const photo = { x: 0, y, w: b.photoSize('w', b.w * 0.48, b.w), h: b.floor - y }
    b.photo('photo', c.photo, photo)
    const x = photo.w + 65
    const [w, chip, space] = [b.w - m - x, 82, 18]
    const rows = Math.ceil(c.items.length / 2)
    const height = rows * chip + Math.max(0, rows - 1) * space
    const foot = c.foot ? b.sizeOf(c.foot, b.type('body'), w).h + 84 : 0
    const top = y + Math.max(0, (photo.h - height - foot) / 2)
    b.list({ x, y: top, w, h: height }, c.items, { cols: 2, gap: space }, (cell, item) => {
      b.rect('card', cell, null, { role: 'bg', radius: cell.h / 2, stroke: color('mainText'), sw: 3 })
      const style = b.type('body', { ...BOLD, ...CENTER, ...POINT })
      put(b, inset(cell, 14, 6), { slot: 'title', html: item.title, style })
    })
    if (!c.foot) return
    const end = top + height + 42
    b.line('rule', x, end, w, 0, color('ink'))
    b.stack({ x, y: end + 42, w, h: b.floor - edge / 2 - end - 42 }, [
      { slot: 'foot', html: c.foot, style: b.type('body') }
    ])
  }
}

const process: Layout = {
  id: 'process',
  name: '나란한 세로 사진',
  group: '사진 여러 장',
  photoEdges: ['s'],
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 4 },
  sample: prompts(['lead', 'title'], 3),
  build(b, c) {
    const area = frame(b, c, 'line', { align: 'left' })
    b.list(area, c.items, { cols: c.items.length, gap: COL_GAP }, (cell, item, i) => {
      const text = photoOver(b, item.photo, cell, Math.min(280, cell.h * 0.6), 24)
      b.stack(text, [numeral(b, i), ...pair(b, item)])
    })
  }
}

const steps: Layout = {
  id: 'steps',
  name: '번호가 있는 줄',
  group: '목록과 표',
  fields: FRAME,
  items: { fields: ['title', 'body'], max: 7 },
  sample: prompts(['lead', 'title'], 5),
  build(b, c) {
    ruled(b, frame(b, c), c.items, (cell, item, i) => {
      put(b, part(cell, 0, 0.15), numeral(b, i, 'center'))
      put(b, inset(part(cell, 0.2, 0.46), 0, 8), { slot: 'title', html: item.title, style: b.type('body', BOLD) })
      put(b, inset(part(cell, 0.49, 1), 0, 8), { slot: 'body', html: item.body, style: b.type('body', SUB) })
    })
  }
}

const journey: Layout = {
  id: 'journey',
  name: '세로로 이은 원형 사진',
  group: '이어진 그림',
  photoEdges: 'square',
  fields: ['lead', 'title', 'sub'],
  items: { fields: ['photo', 'title', 'body'], max: 5 },
  sample: prompts(['lead', 'title', 'sub'], 4),
  build(b, c) {
    const { edge } = b.mood
    const panel = b.w * 0.41
    b.rect('panel', { x: 0, y: 0, w: panel, h: b.floor }, color('soft'))
    head(b, c, { align: 'left', x: edge, w: panel - edge - 24, h: b.bottom - b.top })
    const x = panel + 65
    const area = { x, y: b.top, w: b.w - x - 40, h: b.bottom - b.top }
    const cell = area.h / Math.max(1, c.items.length)
    const d = b.photoSize('w', Math.min(173, cell - 30), Math.min(area.w, cell))
    // 첫 사진의 위와 마지막 사진의 아래가 위아래 여백에 맞는다
    const spread = { ...area, y: area.y - (cell - d) / 2, h: area.h + cell - d }
    const line = { x: x + d / 2, y: area.y + d / 2, h: area.h - d }
    b.line('path', line.x, line.y, 0, line.h, color('edge'), { dash: true })
    b.list(spread, c.items, {}, (cell, item, i) => {
      circle(b, 'photo', item.photo, x + d / 2, cell.y + cell.h / 2, d)
      const left = x + d + 42
      const text = { x: left, y: cell.y + 6, w: right(cell) - left, h: cell.h - 12 }
      b.stack(
        text,
        [
          { slot: 'step', html: `STEP ${i + 1}`, style: b.type('body', { ...BOLD, ...POINT }) },
          { slot: 'title', html: item.title, style: b.type('body', BOLD) },
          { slot: 'body', html: item.body, style: b.type('body', SUB) }
        ],
        'center'
      )
    })
  }
}

const principle: Layout = {
  id: 'principle',
  name: '가로로 이은 원형 사진',
  group: '이어진 그림',
  photoEdges: 'square',
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], 3),
  build(b, c) {
    b.bgTo = color('fade')
    const area = frame(b, c)
    if (c.foot) thinLine(b, 'rule', area.x, bottom(area), area.w)
    const gap = 50
    b.list(area, c.items, { cols: c.items.length, gap }, (cell, item, i) => {
      const lines = [numeral(b, i, 'center'), ...pair(b, item, 'center')]
      const d = b.photoSize('w', Math.min(cell.w, cell.h * 0.55), Math.min(cell.w, cell.h))
      const above = d + 28
      const used = b.stack({ ...cell, y: cell.y + above, h: cell.h - above - 20 }, lines, 'center')
      const cy = used.y - above + d / 2
      circle(b, 'photo', item.photo, cell.x + cell.w / 2, cy, d)
      if (i) b.icon('arrow', 'ChevronRight', cell.x - gap / 2 - 24, cy - 24, 48, { color: color('mainText') })
    })
  }
}

export const PROCEDURES = [about, process, steps, journey, principle]
