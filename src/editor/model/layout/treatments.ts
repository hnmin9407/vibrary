/** 시술: 필요한 경우와 특징 */
import { color } from '../theme'
import { bottom, inset, right } from '../geometry'
import { BOLD, circle, COL_GAP, FRAME, frame, head, numeral, pair, part, POINT, put, ruled } from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const reasons: Layout = {
  id: 'reasons',
  name: '가운데 사진, 네 모서리 카드',
  group: '이어진 그림',
  fields: [...FRAME, 'photo'],
  items: { fields: ['title', 'body'], max: 4 },
  sample: prompts(['lead', 'title'], 4),
  build(b, c) {
    b.bgTo = color('fade')
    const area = inset(frame(b, c), -20, 0)
    const [cx, cy] = [area.x + area.w / 2, area.y + area.h / 2]
    circle(b, 'photo', c.photo, cx, cy, Math.min(500, area.h * 0.74))
    const card = { w: 324, h: Math.min(238, area.h * 0.36) }
    b.list(area, c.items, { cols: 2 }, (cell, item, i) => {
      const [left, up] = [i % 2 === 0, i < 2]
      const box = { ...card, x: left ? cell.x : right(cell) - card.w, y: up ? cell.y : bottom(cell) - card.h }
      const from = up ? bottom(box) : box.y
      const turn = from + (up ? 54 : -54)
      const x = box.x + card.w / 2
      const reach = left ? 81 : -81
      b.line('lineDown', x, from, 0, turn - from, color('main'), { dash: true, sw: 2 })
      b.line('lineAcross', x, turn, reach, 0, color('main'), { dash: true, sw: 2 })
      b.rect('dot', { x: x + reach - 7, y: turn - 7, w: 14, h: 14 }, color('main'), { kind: 'ellipse' })
      b.rect('card', box, color('card'), { role: 'bg', radius: b.mood.radius, stroke: color('edge'), sw: 2 })
      const [title, body] = pair(b, item, 'center')
      b.stack(inset(box, 20, 16), [{ ...title, style: { ...title.style, ...POINT } }, body], 'center')
    })
  }
}

const device: Layout = {
  id: 'device',
  name: '오른쪽 위 사진, 아래 목록',
  group: '사진 한 장',
  photoEdges: ['s', 'w'],
  fields: ['lead', 'title', 'sub', 'photo'],
  items: { fields: ['title', 'body'], max: 5 },
  sample: prompts(['lead', 'title'], 3),
  build(b, c) {
    const { margin: m, gap } = b.mood
    const w = b.photoSize('w', b.w * 0.42, b.w)
    const x = b.w - w
    const text = head(b, c, { align: 'left', y: b.top + 20, w: x - m - 24 }) + gap
    // 배경 없는 사진이 떠 보이지 않게 목록의 윗줄까지 채운다
    const y = Math.max(b.photoSize('h', b.h * 0.39 + gap, b.h), text)
    b.photo('photo', c.photo, { x, y: 0, w, h: y })
    ruled(b, { x: m, y, w: b.w - m * 2, h: b.bottom - y }, c.items, (cell, item, i) => {
      put(b, part(cell, 0, 0.14), numeral(b, i, 'center'))
      b.stack(inset(part(cell, 0.18, 1), 0, 8), pair(b, item), 'center')
    })
  }
}

const audience: Layout = {
  id: 'audience',
  name: '바둑판 원형 사진',
  group: '사진 여러 장',
  photoEdges: 'square',
  fields: FRAME,
  items: { fields: ['photo', 'title'], max: 9, grid: true },
  sample: prompts(['lead', 'title'], 6),
  build(b, c) {
    b.bg = color('field')
    b.list(frame(b, c), c.items, { cols: b.cols(3, c.items), gap: COL_GAP }, (cell, item) => {
      const d = b.photoSize('w', Math.min(cell.w - 30, cell.h - 70), Math.min(cell.w, cell.h))
      const text = Math.min(70, cell.h - d)
      const y = cell.y + (cell.h - d - text) / 2
      circle(b, 'photo', item.photo, cell.x + cell.w / 2, y + d / 2, d)
      const style = b.type('body', { ...BOLD, align: 'center' })
      put(b, { ...cell, y: y + d + 12, h: text - 12 }, { slot: 'title', html: item.title, style })
    })
  }
}
export const TREATMENTS = [reasons, device, audience]
