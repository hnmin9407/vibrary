/** 표지 */
import { color } from '../theme'
import { bottom } from '../geometry'
import { BOLD, CENTER, strongLine, SUB, thinLine } from './parts'
import { prompts } from './prompts'
import type { Layout } from './types'

const portrait: Layout = {
  id: 'cover-portrait',
  name: '오른쪽 세로 사진, 왼쪽 제목',
  group: '표지',
  photoEdges: ['w'],
  logo: 'topLeft',
  fields: ['lead', 'title', 'sub', 'tag', 'photo'],
  sample: prompts(['title', 'sub', 'tag']),
  build(b, c) {
    const { margin: m } = b.mood
    const photo = b.photoSize('w', b.w * 0.46, b.w)
    const x = b.w - photo
    b.photo('photo', c.photo, { x, y: 0, w: photo, h: b.h })
    const w = x - m - 24
    const y = b.h * 0.2
    b.stack({ x: m, y, w, h: b.h * 0.6 }, [
      { slot: 'lead', html: c.lead, style: b.type('item', SUB) },
      { slot: 'title', html: c.title, style: b.type('cover'), gap: 8 },
      { slot: 'sub', html: c.sub, style: b.type('body', SUB), gap: 28 }
    ])
    if (!c.tag) return
    const foot = { x: m, y: b.bottom - 60, w: w - 24, h: 60 }
    b.line('rule', m, foot.y - 16, foot.w, 0, color('ink'))
    b.stack(foot, [{ slot: 'tag', html: c.tag, style: b.type('body', BOLD) }], 'bottom')
  }
}

const photo: Layout = {
  id: 'cover-photo',
  name: '위 제목, 아래 넓은 사진',
  group: '표지',
  photoEdges: ['n'],
  logo: 'topRight',
  fields: ['lead', 'title', 'sub', 'photo'],
  sample: prompts(['lead', 'title', 'sub']),
  build(b, c) {
    const { margin: m } = b.mood
    const lines = [
      { slot: 'lead', html: c.lead, style: b.type('item', SUB) },
      { slot: 'title', html: c.title, style: b.type('cover'), gap: 6 },
      { slot: 'sub', html: c.sub, style: b.type('body', SUB), gap: 24 }
    ]
    const y = b.stackAbove({ x: m, y: b.top, w: b.w - m * 2, h: b.h * 0.4 }, lines, b.mood.gap)
    b.photo('photo', c.photo, { x: 0, y, w: b.w, h: b.h - y })
  }
}

const news: Layout = {
  id: 'cover-news',
  name: '위 머리줄, 아래 넓은 사진',
  group: '표지',
  photoEdges: ['n'],
  logo: 'topRight',
  fields: ['tag', 'by', 'title', 'sub', 'photo'],
  sample: prompts(['tag', 'by', 'title', 'sub']),
  build(b, c) {
    const { margin: m, gap } = b.mood
    const w = b.w - m * 2
    const strip = { x: m, y: Math.max(m, b.top), w: w / 2 - 20, h: 86 }
    strongLine(b, 'ruleTop', m, strip.y, w)
    b.stack(strip, [{ slot: 'tag', html: c.tag, style: b.type('body', BOLD) }], 'center')
    const by = b.type('body', { ...SUB, align: 'right' })
    b.stack({ ...strip, x: b.w / 2 + 20 }, [{ slot: 'by', html: c.by, style: by }], 'center')
    thinLine(b, 'ruleBottom', m, bottom(strip), w)
    const lines = [
      { slot: 'title', html: c.title, style: b.type('cover', CENTER) },
      { slot: 'sub', html: c.sub, style: b.type('body', { ...SUB, ...CENTER }), gap: 24 }
    ]
    const y = b.stackAbove({ x: m, y: bottom(strip) + gap, w, h: b.h * 0.4 }, lines, gap)
    b.photo('photo', c.photo, { x: 0, y, w: b.w, h: b.h - y })
  }
}
export const COVERS = [portrait, photo, news]
