/** 질환과 원인 */
import { color } from '../theme'
import { bottom, clamp, inset, onCircle, right } from '../geometry'
import {
  BOLD,
  CENTER,
  circle,
  COL_GAP,
  FRAME,
  frame,
  head,
  strongLine,
  iconOver,
  orbit,
  pair,
  POINT,
  put,
  SUB
} from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const definition: Layout = {
  id: 'definition',
  name: '가운데 넓은 사진',
  group: '사진 한 장',
  photoEdges: ['n'],
  fields: [...FRAME, 'photo'],
  sample: prompts(['lead', 'title', 'sub', 'foot']),
  build(b, c) {
    b.bgTo = color('fade')
    b.photo('photo', c.photo, frame(b, c, 'label', { abovePhoto: true }), { radius: b.mood.radius })
  }
}

const layers: Layout = {
  id: 'layers',
  name: '왼쪽 사진, 오른쪽 짚는 글',
  group: '사진 한 장',
  photoEdges: ['e'],
  fields: [...FRAME, 'photo'],
  items: { fields: ['title', 'body'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], 3),
  build(b, c) {
    const area = frame(b, c)
    const w = b.photoSize('w', 540, area.w)
    const edge = area.x + w
    b.photo('photo', c.photo, { ...area, w })
    const x = edge - 80
    b.list({ ...area, x, w: right(area) - x }, c.items, {}, (cell, item) => {
      const text = { ...cell, x: edge + 86, w: right(cell) - edge - 86 }
      const [title, body] = pair(b, item)
      const used = b.stack(text, [{ ...title, style: { ...title.style, ...POINT } }, body], 'center')
      const y = used.y + 30
      b.rect('dot', { x: cell.x, y: y - 7, w: 14, h: 14 }, color('white'), { kind: 'ellipse' })
      b.line('lineIn', cell.x + 14, y, edge - cell.x - 14, 0, color('white'))
      b.line('lineOut', edge, y, 62, 0, color('ink'))
    })
  }
}

const causes: Layout = {
  id: 'causes',
  name: '나란한 아이콘',
  group: '카드와 아이콘',
  fields: FRAME,
  items: { fields: ['icon', 'title', 'body'], max: 4 },
  sample: prompts(
    ['lead', 'title', 'foot'],
    [{ icon: 'Sun' }, { icon: 'HeartPulse' }, { icon: 'Dna' }, { icon: 'Hand' }]
  ),
  build(b, c) {
    const area = frame(b, c)
    strongLine(b, 'ruleTop', area.x, area.y, area.w)
    strongLine(b, 'ruleBottom', area.x, bottom(area), area.w)
    b.list(area, c.items, { cols: c.items.length }, (cell, item, i) => {
      if (i) b.line('divider', cell.x, cell.y + cell.h * 0.18, 0, cell.h * 0.64, color('line'))
      iconOver(b, inset(cell, 10, 16), item.icon, { size: 96, gap: 32 }, pair(b, item, 'center', 10))
    })
  }
}

const habits: Layout = {
  id: 'habits',
  name: '왼쪽에 사진이 있는 카드',
  group: '사진 여러 장',
  photoEdges: ['e'],
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 6, grid: true },
  sample: prompts(['lead', 'title'], 4),
  build(b, c) {
    b.bg = color('field')
    b.list(frame(b, c), c.items, { cols: b.cols(2, c.items), gap: COL_GAP }, (cell, item, i) => {
      b.rect('card', cell, color('card'), { role: 'bg' })
      const w = b.photoSize('w', cell.w * 0.38, cell.w)
      b.photo('photo', item.photo, { ...cell, w })
      const number = { slot: 'number', html: `0${i + 1}`, style: b.type('body', { ...BOLD, ...POINT }) }
      const text = { x: cell.x + w + 28, y: cell.y + 16, w: cell.w - w - 40, h: cell.h - 32 }
      b.stack(text, [number, ...pair(b, item)], 'center')
    })
  }
}

const around: Layout = {
  id: 'around',
  name: '가운데 사진, 둘러싼 원',
  group: '이어진 그림',
  fields: [...FRAME, 'photo'],
  items: { fields: ['icon', 'title'], max: 7 },
  sample: prompts(
    ['lead', 'title'],
    [
      { icon: 'Thermometer' },
      { icon: 'Flame' },
      { icon: 'Sun' },
      { icon: 'Brain' },
      { icon: 'Dumbbell' },
      { icon: 'Wine' }
    ]
  ),
  build(b, c) {
    b.bgTo = color('fade')
    const area = frame(b, c)
    const size = clamp(area.h * 0.29, 150, 215)
    const { cx, cy, d } = orbit(b, area, size)
    circle(b, 'photo', c.photo, cx, cy, d - size - 36)
    b.ring(area, c.items, { size, start: -90 - 180 / c.items.length }, (cell, item) => {
      b.rect('card', cell, color('card'), { role: 'bg', kind: 'ellipse' })
      const lines = [{ slot: 'title', html: item.title, style: b.type('body', { ...BOLD, ...CENTER }) }]
      iconOver(b, inset(cell, 14, 20), item.icon, { size: size * 0.33, gap: 6 }, lines)
    })
  }
}

const cycle: Layout = {
  id: 'cycle',
  name: '원으로 도는 순환',
  group: '이어진 그림',
  fields: FRAME,
  items: { fields: ['icon', 'title'], max: 6 },
  sample: prompts(
    ['lead', 'title', 'foot'],
    [{ icon: 'Wind' }, { icon: 'Hand' }, { icon: 'ShieldOff' }, { icon: 'Flame' }, { icon: 'Zap' }]
  ),
  build(b, c) {
    b.bg = color('field')
    const { margin: m, gap } = b.mood
    const y = head(b, c) + gap
    const area = { x: m, y, w: b.w - m * 2, h: b.bottom - y }
    const size = clamp(area.h * 0.28, 150, 205)
    const { cx, cy, d } = orbit(b, area, size)
    const step = 360 / c.items.length
    b.ring(area, c.items, { size, start: -90 }, (cell, item, i) => {
      const ink = color(i ? 'mainText' : 'onMain')
      b.rect('card', cell, color(i ? 'card' : 'main'), { role: 'bg', kind: 'ellipse' })
      const style = b.type('body', { ...BOLD, ...CENTER, color: color(i ? 'ink' : 'onMain') })
      const lines = [{ slot: 'title', html: item.title, style }]
      iconOver(b, inset(cell, 14, 20), item.icon, { size: size * 0.34, gap: 6, tone: ink }, lines)
      const degree = -90 + step * (i + 0.5)
      const [ax, ay] = onCircle(area, d / 2, degree)
      b.icon('arrow', 'ChevronRight', ax - 24, ay - 24, 48, { color: color('mainText'), turn: Math.round(degree + 90) })
    })
    const w = d - size
    const style = b.type('body', { ...SUB, ...CENTER })
    put(b, { x: cx - w / 2, y: cy - w / 2, w, h: w }, { slot: 'foot', html: c.foot, style })
  }
}
export const CAUSES = [definition, layers, causes, habits, around, cycle]
