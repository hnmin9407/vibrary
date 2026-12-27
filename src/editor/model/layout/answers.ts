/** 질문과 마무리 */
import type { Item } from '../content'
import type { Rect } from '../types'
import { color } from '../theme'
import { bottom, inset } from '../geometry'
import { type Builder } from './builder'
import { BOLD, CENTER, COL_GAP, FRAME, frame, strongLine, POINT, put, sidePhoto, SUB } from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const BORDER = 3
/** 질문 줄이 있는 상자. 답이 들어갈 영역을 돌려준다 */
function question(b: Builder, cell: Rect, item: Item, band: number): Rect {
  const { radius } = b.mood
  b.rect('card', cell, color('card'), { role: 'bg', radius, stroke: color('edge'), sw: BORDER })
  const strip = { ...inset(cell, BORDER), h: band }
  b.rect('band', strip, color('tint'), { radius: radius - BORDER, corners: 'top' })
  const d = Math.min(60, band * 0.7)
  const mark = { x: cell.x + 48, y: strip.y + (band - d) / 2, w: d, h: d }
  b.rect('disc', mark, color('main'), { kind: 'ellipse' })
  put(b, mark, { slot: 'q', html: 'Q', style: b.type('body', { ...BOLD, ...CENTER, color: color('onMain') }) })
  const x = cell.x + 150
  const w = cell.x + cell.w - 40 - x
  put(b, { x, y: strip.y + 6, w, h: band - 12 }, { slot: 'title', html: item.title, style: b.type('item', BOLD) })
  return { x, y: bottom(strip), w, h: bottom(cell) - bottom(strip) }
}

const answer: Layout = {
  id: 'answer',
  name: '큰 글 상자 안 작은 사진',
  group: '사진 한 장',
  photoEdges: ['w'],
  fields: [...FRAME, 'photo'],
  items: { fields: ['title', 'body', 'extra'], max: 1 },
  sample: prompts(['lead', 'title'], 1),
  build(b, c) {
    const area = frame(b, c)
    const start = 290
    const w = b.photoSize('w', start, area.w)
    b.list(area, c.items, {}, (cell, item) => {
      const box = inset(question(b, cell, item, 130), 0, 44)
      const style = b.type('item', { ...BOLD, ...POINT })
      const used = b.stack({ ...box, h: box.h * 0.35 }, [{ slot: 'body', html: item.body, style }])
      const y = bottom(used) + 32
      const extra = { slot: 'extra', html: item.extra, style: b.type('body', SUB) }
      put(b, { ...box, y, w: box.w * 0.54 + start - w, h: bottom(box) - y }, extra, 'top')
    })
    const h = Math.min(336, (area.h - 130) * 0.5)
    const at = { x: area.x + area.w - 48 - w, y: bottom(area) - 44 - h, w, h }
    b.photo('photo', c.photo, at, { radius: b.mood.radius })
  }
}

const qna: Layout = {
  id: 'qna',
  name: '위아래로 나눈 가로 카드',
  group: '목록과 표',
  fields: FRAME,
  items: { fields: ['title', 'body', 'extra'], max: 4 },
  sample: prompts(['lead', 'title'], 3),
  build(b, c) {
    b.list(frame(b, c), c.items, { gap: COL_GAP }, (cell, item) => {
      const box = question(b, cell, item, Math.min(92, cell.h * 0.42))
      const lines = [
        { slot: 'body', html: item.body, style: b.type('body', { ...BOLD, ...POINT }) },
        { slot: 'extra', html: item.extra, style: b.type('body', SUB) }
      ]
      b.stack(inset(box, 0, 10), lines, 'center')
    })
  }
}

const message: Layout = {
  id: 'message',
  name: '오른쪽 세로 사진, 왼쪽 인용',
  group: '사진 한 장',
  photoEdges: ['w'],
  logo: 'topLeft',
  fields: ['title', 'sub', 'tag', 'by', 'photo'],
  sample: prompts(['title', 'sub', 'tag', 'by']),
  build(b, c) {
    b.bg = color('field')
    const { margin: m } = b.mood
    const x = sidePhoto(b, c.photo)
    const w = x + b.w * 0.08
    b.stack({ x: m, y: b.top + 24, w, h: b.h * 0.62 }, [
      { slot: 'quote', html: '“', style: b.type('cover', { ...POINT, lh: 1.05 }) },
      { slot: 'title', html: c.title, style: b.type('title'), gap: -20 },
      { slot: 'sub', html: c.sub, style: b.type('body'), gap: 36 }
    ])
    const sign = b.stack(
      { x: m, y: b.bottom - 130, w: x - b.w * 0.04, h: 130 },
      [
        { slot: 'tag', html: c.tag, style: b.type('body', SUB) },
        { slot: 'by', html: c.by, style: b.type('body', BOLD) }
      ],
      'bottom'
    )
    if (sign.h) strongLine(b, 'rule', m, sign.y - 24, 108)
  }
}

const summary: Layout = {
  id: 'end-summary',
  name: '둥근 가로 카드',
  group: '목록과 표',
  logo: 'topRight',
  fields: FRAME,
  items: { fields: ['icon', 'title'], max: 6 },
  sample: prompts(['lead', 'title'], [{ icon: 'Sun' }, { icon: 'ScanFace' }, { icon: 'CalendarCheck' }]),
  build(b, c) {
    b.bgTo = color('fade')
    b.list(frame(b, c), c.items, { gap: COL_GAP }, (cell, item) => {
      b.rect('card', cell, color('card'), { role: 'bg', radius: cell.h / 2 })
      const size = Math.min(70, cell.h * 0.55)
      b.icon('icon', item.icon, cell.x + 74, cell.y + (cell.h - size) / 2, size, { color: color('mainText'), sw: 1.4 })
      const text = { ...cell, x: cell.x + 200, w: cell.w - 260 }
      put(b, inset(text, 0, 8), { slot: 'title', html: item.title, style: b.type('item') })
    })
  }
}
export const ANSWERS = [answer, qna, message, summary]
