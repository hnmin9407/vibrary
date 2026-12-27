/** 증상 */
import { color } from '../theme'
import { bottom, inset, right } from '../geometry'
import {
  BOLD,
  CENTER,
  COL_GAP,
  FRAME,
  frame,
  head,
  strongLine,
  label,
  pair,
  part,
  POINT,
  put,
  ruled,
  sidePhoto,
  thinLine
} from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const checklist: Layout = {
  id: 'checklist',
  name: '네모 체크 목록',
  group: '목록과 표',
  fields: FRAME,
  items: { fields: ['title'], max: 7 },
  sample: prompts(['lead', 'title', 'foot'], 5),
  build(b, c) {
    b.bg = color('field')
    const area = frame(b, c, 'label')
    b.rect('panel', area, color('card'), { radius: b.mood.radius })
    const checked = Math.ceil(c.items.length / 2)
    b.list(inset(area, 65, 20), c.items, {}, (cell, item, i) => {
      if (i) thinLine(b, 'rule', cell.x, cell.y, cell.w)
      const on = i < checked
      const size = Math.min(50, cell.h * 0.6)
      const box = { x: cell.x, y: cell.y + (cell.h - size) / 2, w: size, h: size }
      const edge = on ? {} : { stroke: color('line'), sw: 3 }
      b.rect('box', box, color(on ? 'main' : 'card'), { radius: 8, ...edge })
      if (on)
        b.icon('tick', 'Check', box.x + size * 0.14, box.y + size * 0.14, size * 0.72, {
          color: color('onMain'),
          sw: 2.5
        })
      const text = { ...cell, x: cell.x + 97, w: cell.w - 97 }
      put(b, inset(text, 0, 6), { slot: 'title', html: item.title, style: b.type('item') })
    })
  }
}

const symptoms: Layout = {
  id: 'symptoms',
  name: '왼쪽 이름, 오른쪽 설명',
  group: '목록과 표',
  fields: FRAME,
  items: { fields: ['title', 'body'], max: 7 },
  sample: prompts(['lead', 'title'], 5),
  build(b, c) {
    const area = frame(b, c)
    const names = 0.33
    b.rect('column', part(area, 0, names), color('tint'))
    ruled(b, area, c.items, (cell, item) => {
      const name = b.type('body', { ...BOLD, ...CENTER, ...POINT })
      put(b, inset(part(cell, 0, names), 16, 8), { slot: 'title', html: item.title, style: name })
      put(b, inset(part(cell, names + 0.07, 1), 0, 8), { slot: 'body', html: item.body, style: b.type('body') })
    })
  }
}

const signs: Layout = {
  id: 'signs',
  name: '오른쪽 세로 사진, 왼쪽 목록',
  group: '사진 한 장',
  photoEdges: ['w'],
  fields: [...FRAME, 'photo'],
  items: { fields: ['title', 'body'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], 3),
  build(b, c) {
    b.bg = color('field')
    const { margin: m, edge } = b.mood
    const x = sidePhoto(b, c.photo)
    b.line('ruleTop', 0, b.top, x + b.w * 0.3, 0, color('ink'))
    const w = x + b.w * 0.06
    let y = head(b, c, { align: 'left', y: b.top + 64, w }) + 28
    if (c.foot) y = bottom(label(b, c.foot, m, y, 'left', w)) + 28
    const area = { x: m, y, w: x, h: b.floor - edge / 2 - y }
    b.list(area, c.items, {}, (cell, item, i) => {
      if (i) b.line('rule', cell.x, cell.y, cell.w, 0, color('ink'), { sw: 1.5 })
      const [title, body] = pair(b, item)
      b.stack(inset(cell, 0, 8), [title, { ...body, style: b.type('body') }], 'center')
    })
  }
}

/** 뒤 단계일수록 진한 색 */
const TONES = [
  { tone: color('shade'), dark: 82, ink: color('onShade') },
  { tone: color('shade'), dark: 100, ink: color('onShade') },
  { tone: color('deep'), dark: 100, ink: color('white') }
]
const stages: Layout = {
  id: 'stages',
  name: '점점 높아지는 사진 기둥',
  group: '이어진 그림',
  fields: FRAME,
  items: { fields: ['photo', 'title', 'body'], max: 4 },
  sample: prompts(['lead', 'title', 'foot'], 3),
  build(b, c) {
    const count = c.items.length
    b.list(frame(b, c), c.items, { cols: count, gap: COL_GAP }, (cell, item, i) => {
      const { tone, dark, ink } = TONES[count > 1 ? Math.round((i / (count - 1)) * 2) : 1]
      const drop = (count - 1 - i) * 58
      const box = { ...cell, y: cell.y + drop, h: cell.h - drop }
      b.photo('photo', item.photo, box, { radius: Math.ceil(cell.w / 2), corners: 'top', shade: 'bottom', tone, dark })
      const lines = pair(b, item, 'center').map(l => ({ ...l, style: { ...l.style, color: ink } }))
      b.stack({ ...inset(cell, 14), y: bottom(cell) - 220, h: 190 }, lines, 'bottom')
    })
  }
}

const VALUES = ['body', 'extra', 'more'] as const
const similar: Layout = {
  id: 'similar',
  name: '나란한 사진, 아래 비교 줄',
  group: '사진 여러 장',
  photoEdges: ['s'],
  fields: FRAME,
  items: { fields: ['photo', 'title', ...VALUES], max: 4, cells: true },
  sample: prompts(['lead', 'title'], 3),
  build(b, c) {
    const area = frame(b, c)
    const photo = b.photoSize('h', area.h * 0.3, area.h)
    const top = area.y + photo + 88
    const row = (bottom(area) - top) / VALUES.length
    strongLine(b, 'ruleTop', area.x, top, area.w)
    VALUES.slice(1).forEach((name, i) => thinLine(b, `rule-${name}`, area.x, top + row * (i + 1), area.w))
    strongLine(b, 'ruleBottom', area.x, bottom(area), right(area) - area.x)
    b.list(area, c.items, { cols: c.items.length, gap: COL_GAP }, (cell, item) => {
      b.photo('photo', item.photo, { ...cell, h: photo })
      const title = b.type('body', { ...BOLD, ...CENTER, ...POINT })
      put(b, { ...cell, y: cell.y + photo + 8, h: 72 }, { slot: 'title', html: item.title, style: title })
      VALUES.forEach((slot, i) => {
        const box = inset({ ...cell, y: top + row * i, h: row }, 0, 4)
        put(b, box, { slot, html: item[slot], style: b.type('body', CENTER) })
      })
    })
  }
}
export const SYMPTOMS = [checklist, symptoms, signs, stages, similar]
