/** 관리: 회복과 예방 */
import { color } from '../theme'
import { inset } from '../geometry'
import { BOLD, COL_GAP, FRAME, frame, iconOver, numeral, pair, part, POINT, put, SUB, thinLine } from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const recovery: Layout = {
  id: 'recovery',
  name: '세로 이음선 목록',
  group: '이어진 그림',
  fields: FRAME,
  items: { fields: ['title', 'body', 'extra'], max: 6 },
  sample: prompts(['lead', 'title', 'foot'], 4),
  build(b, c) {
    const area = frame(b, c, 'note')
    const count = c.items.length
    const row = area.h / Math.max(1, count)
    const x = area.x + 26
    b.line('path', x, area.y + row / 2, 0, row * (count - 1), color('main'), { sw: 3 })
    b.list(area, c.items, {}, (cell, item, i) => {
      const box = part(cell, 0.12, 1)
      if (i) thinLine(b, 'rule', box.x, cell.y, box.w)
      const dot = { x: x - 17, y: cell.y + cell.h / 2 - 17, w: 34, h: 34 }
      const last = i === count - 1
      b.rect('dot', dot, color(last ? 'main' : 'paper'), { kind: 'ellipse', stroke: color('main'), sw: 4 })
      const title = b.type('item', { ...BOLD, ...POINT })
      put(b, inset(part(cell, 0.12, 0.38), 0, 8), { slot: 'title', html: item.title, style: title })
      const lines = [
        { slot: 'body', html: item.body, style: b.type('body', BOLD) },
        { slot: 'extra', html: item.extra, style: b.type('body', SUB) }
      ]
      b.stack(inset(part(cell, 0.4, 1), 0, 8), lines, 'center')
    })
  }
}

const prevention: Layout = {
  id: 'prevention',
  name: '나란한 세로 카드',
  group: '카드와 아이콘',
  fields: FRAME,
  items: { fields: ['icon', 'title', 'body'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], [{ icon: 'Thermometer' }, { icon: 'Droplets' }, { icon: 'Bath' }]),
  build(b, c) {
    b.bgTo = color('fade')
    b.list(frame(b, c), c.items, { cols: c.items.length, gap: COL_GAP }, (cell, item) => {
      b.rect('card', cell, color('card'), { role: 'bg', radius: b.mood.radius })
      iconOver(b, inset(cell, 14, 24), item.icon, { size: 96, gap: 32 }, pair(b, item, 'center', 10))
    })
  }
}

const order: Layout = {
  id: 'order',
  name: '왼쪽 사진, 오른쪽 글 줄',
  group: '사진 여러 장',
  photoEdges: ['e'],
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 5 },
  sample: prompts(['lead', 'title'], 3),
  build(b, c) {
    b.list(frame(b, c), c.items, { gap: COL_GAP }, (cell, item, i) => {
      const w = b.photoSize('w', cell.w * 0.44, cell.w)
      b.photo('photo', item.photo, { ...cell, w })
      const left = w / cell.w + 0.04
      const text = part(cell, left, 1)
      if (i) thinLine(b, 'rule', text.x, cell.y - COL_GAP / 2, text.w)
      put(b, part(cell, left + 0.01, left + 0.11), numeral(b, i, 'center'))
      b.stack(inset(part(cell, left + 0.15, 1), 0, 8), pair(b, item), 'center')
    })
  }
}
export const CARE = [recovery, prevention, order]
