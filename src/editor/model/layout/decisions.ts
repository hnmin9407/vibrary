/** 관리: 해도 되는 것과 피할 것 */
import { color } from '../theme'
import { inset } from '../geometry'
import { BOLD, CENTER, COL_GAP, FRAME, frame, strongLine, numeral, pair, part, photoOver, put, thinLine } from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const myth: Layout = {
  id: 'myth',
  name: '왼쪽 표시가 있는 가로 카드',
  group: '목록과 표',
  fields: FRAME,
  items: { fields: ['mark', 'title', 'body'], max: 5 },
  sample: prompts(['lead', 'title'], [{ mark: 'X' }, { mark: 'X' }, { mark: 'Circle' }]),
  build(b, c) {
    b.bg = color('field')
    b.list(frame(b, c), c.items, { gap: COL_GAP }, (cell, item) => {
      b.rect('card', cell, color('card'), { role: 'bg', radius: b.mood.radius })
      const yes = item.mark !== 'X'
      const size = Math.min(cell.h * 0.6, 104) * (yes ? 1 : 1.2)
      const [cx, cy] = [cell.x + 104, cell.y + cell.h / 2]
      b.icon('mark', item.mark, cx - size / 2, cy - size / 2, size, { color: color(yes ? 'mainText' : 'sub'), sw: 1.6 })
      b.line('divider', cell.x + 208, cell.y + cell.h * 0.25, 0, cell.h * 0.5, color('line'))
      const text = { ...cell, x: cell.x + 256, w: cell.w - 256 - 32 }
      b.stack(inset(text, 0, 16), pair(b, item), 'center')
    })
  }
}

const decision: Layout = {
  id: 'decision',
  name: '좌우 대비 카드',
  group: '카드와 아이콘',
  fields: [...FRAME, 'headA', 'headB'],
  items: { fields: ['title', 'body'], max: 5 },
  sample: prompts(['title', 'foot', 'headA', 'headB'], 3),
  build(b, c) {
    const area = frame(b, c)
    const top = Math.min(230, area.h * 0.42)
    const icon = top * 0.42
    const w = (area.w - COL_GAP) / 2
    const sides = [
      { x: area.x, fill: 'soft', ink: 'ink', tone: 'mainText', glyph: 'House', head: 'headA', slot: 'title' },
      {
        x: area.x + w + COL_GAP,
        fill: 'main',
        ink: 'onMain',
        tone: 'onMain',
        glyph: 'Hospital',
        head: 'headB',
        slot: 'body'
      }
    ] as const
    for (const { x, fill, ink, tone, glyph, head } of sides) {
      b.rect(`${head}Panel`, { ...area, x, w }, color(fill))
      b.icon(`${head}Icon`, glyph, x + (w - icon) / 2, area.y + top * 0.2, icon, { color: color(tone), sw: 1.4 })
      const style = b.type('item', { ...BOLD, ...CENTER, color: color(ink) })
      put(b, { x: x + 20, y: area.y + top * 0.64, w: w - 40, h: top * 0.33 }, { slot: head, html: c[head], style })
    }
    b.list({ ...area, y: area.y + top, h: area.h - top - 24 }, c.items, {}, (cell, item) => {
      for (const { x, ink, slot } of sides) {
        b.line(`rule-${slot}`, x + 65, cell.y, w - 130, 0, color(ink), { opacity: 0.25 })
        const style = b.type('body', { ...CENTER, color: color(ink) })
        put(b, inset({ ...cell, x, w }, 24, 6), { slot, html: item[slot], style })
      }
    })
  }
}

const cautions: Layout = {
  id: 'cautions',
  name: '바둑판 사진, 아래 글',
  group: '사진 여러 장',
  photoEdges: ['s'],
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 6, grid: true },
  sample: prompts(['title'], 4),
  build(b, c) {
    b.list(frame(b, c), c.items, { cols: b.cols(2, c.items), gap: COL_GAP + 8 }, (cell, item, i) => {
      const text = photoOver(b, item.photo, cell, Math.min(110, cell.h * 0.5), 14)
      put(b, { ...text, w: 66 }, numeral(b, i))
      const lines = [
        { slot: 'title', html: item.title, style: b.type('body', BOLD) },
        { slot: 'body', html: item.body, style: b.type('body') }
      ]
      b.stack({ ...text, x: cell.x + 76, w: cell.w - 76 }, lines, 'center')
    })
  }
}

const avoid: Layout = {
  id: 'avoid',
  name: '바둑판 금지 아이콘',
  group: '카드와 아이콘',
  fields: FRAME,
  items: { fields: ['icon', 'title'], max: 9, grid: true },
  sample: prompts(
    ['lead', 'title', 'foot'],
    [
      { icon: 'Wine' },
      { icon: 'Cigarette' },
      { icon: 'Flame' },
      { icon: 'Dumbbell' },
      { icon: 'Sun' },
      { icon: 'Hand' }
    ]
  ),
  build(b, c) {
    b.bg = color('field')
    b.list(frame(b, c, 'label'), c.items, { cols: b.cols(3, c.items), gap: COL_GAP }, (cell, item) => {
      const text = 66
      const d = Math.min(cell.w - 40, cell.h - text, 230)
      const [x, y] = [cell.x + (cell.w - d) / 2, cell.y + (cell.h - d - text) / 2]
      b.rect('card', { x, y, w: d, h: d }, color('card'), { kind: 'ellipse', stroke: color('main'), sw: 4 })
      b.icon('icon', item.icon, x + d / 4, y + d / 4, d / 2, { color: color('ink'), sw: 1.4 })
      const side = (d / 2 - 2) * Math.SQRT1_2
      b.line('slash', x + d / 2 - side, y + d / 2 + side, side * 2, -side * 2, color('main'), { sw: 4 })
      const style = b.type('body', { ...BOLD, ...CENTER })
      put(b, { ...cell, y: y + d + 8, h: text - 8 }, { slot: 'title', html: item.title, style })
    })
  }
}

const dodont: Layout = {
  id: 'dodont',
  name: '좌우로 나눈 작은 사진',
  group: '사진 여러 장',
  photoEdges: 'square',
  fields: [...FRAME, 'headA', 'headB'],
  items: { fields: ['title', 'body', 'photo', 'photoB'], max: 4 },
  sample: prompts(['title', 'headA', 'headB'], 3),
  build(b, c) {
    const area = frame(b, c)
    const top = 84
    const sides = [
      {
        box: part(area, 0, 0.475),
        tone: color('mainText'),
        icon: 'Check',
        head: 'headA',
        slot: 'title',
        photo: 'photo'
      },
      { box: part(area, 0.525, 1), tone: color('ink'), icon: 'X', head: 'headB', slot: 'body', photo: 'photoB' }
    ] as const
    for (const { box, tone, icon, head } of sides) {
      b.icon(`${head}Icon`, icon, box.x, area.y + 8, 56, { color: tone, sw: 2 })
      const style = b.type('item', { ...BOLD, color: tone })
      put(b, { x: box.x + 74, y: area.y, w: box.w - 74, h: 72 }, { slot: head, html: c[head], style })
      strongLine(b, `${head}Rule`, box.x, area.y + top, box.w, tone)
    }
    b.list({ ...area, y: area.y + top, h: area.h - top }, c.items, {}, (cell, item, i) => {
      const d = b.photoSize('w', Math.min(162, cell.h - 32), Math.min(sides[0].box.w, cell.h))
      for (const { box, slot, photo } of sides) {
        if (i) thinLine(b, `rule-${slot}`, box.x, cell.y, box.w)
        b.photo(photo, item[photo], { x: box.x, y: cell.y + (cell.h - d) / 2, w: d, h: d })
        const text = { x: box.x + d + 28, y: cell.y + 8, w: box.w - d - 28, h: cell.h - 16 }
        put(b, text, { slot, html: item[slot], style: b.type('body', BOLD) })
      }
    })
  }
}
export const DECISIONS = [myth, decision, cautions, avoid, dodont]
