/** 표지 */
import { BOLD, SUB } from '../parts'
import type { Plan } from '../types'
import { colRule, PAD, rowRule } from './parts'

/** 분류나 이름이 놓이는 가장자리 칸의 높이 */
const STRIP = 96

const portrait: Plan = {
  name: '오른쪽 세로 사진, 왼쪽 세 칸',
  photoEdges: ['w'],
  logo: 'topLeft',
  build(b, c) {
    const { margin: m, gap } = b.mood
    const photo = b.photoSize('w', b.w * 0.4, b.w)
    const x = b.w - photo
    b.photo('photo', c.photo, { x, y: 0, w: photo, h: b.floor })
    colRule(b, 'column', x)
    const box = { x: m, w: x - m - PAD }
    const end = b.floor - STRIP
    const middle = Math.round(b.floor * 0.7)
    const y = b.top + gap / 2
    b.stack({ ...box, y, h: middle - gap - y }, [
      { slot: 'lead', html: c.lead, style: b.type('item', SUB) },
      { slot: 'title', html: c.title, style: b.type('cover'), gap: 8 }
    ])
    rowRule(b, 'middleRule', middle, 0, x)
    b.stack({ ...box, y: middle + PAD, h: end - middle - PAD * 2 }, [
      { slot: 'sub', html: c.sub, style: b.type('body', SUB) }
    ])
    rowRule(b, 'stripRule', end, 0, x)
    b.stack({ ...box, y: end, h: STRIP }, [{ slot: 'tag', html: c.tag, style: b.type('body', BOLD) }], 'center')
  }
}

const photo: Plan = {
  name: '위 제목, 엇갈린 선과 사진',
  photoEdges: ['n'],
  logo: 'topLeft',
  build(b, c) {
    const { margin: m, gap } = b.mood
    const [x, end] = [b.w - 80, b.floor - STRIP]
    const lines = [
      { slot: 'title', html: c.title, style: b.type('cover') },
      { slot: 'lead', html: c.lead, style: b.type('item', BOLD), gap: 18 }
    ]
    const y = Math.round(b.stackAbove({ x: m, y: b.top, w: x - m - PAD, h: b.h * 0.42 }, lines, gap))
    b.photo('photo', c.photo, { x: 0, y, w: x, h: end - y })
    const sub = { slot: 'sub', html: c.sub, style: b.type('body') }
    b.stack({ x: m, y: end, w: x - m - PAD, h: STRIP }, [sub], 'center')
    rowRule(b, 'photoRule', y)
    rowRule(b, 'stripRule', end)
    colRule(b, 'column', x)
  }
}

const news: Plan = {
  name: '위 넓은 사진, 아래 제목',
  photoEdges: ['s'],
  logo: 'topRight',
  build(b, c) {
    const { margin: m, gap } = b.mood
    const tag = { slot: 'tag', html: c.tag, style: b.type('body', BOLD) }
    // 로고 옆에 나란히 놓을 자리가 없으면 로고 아래에 놓는다
    const w = b.sizeOf(c.tag ?? '', tag.style).w
    const start = b.logoAt && b.logoAt.x < m + w + PAD ? b.ceil : 0
    const top = Math.max(b.top, start + STRIP)
    b.stack({ x: m, y: start, w: b.w * 0.3, h: top - start }, [tag], 'center')
    const h = b.photoSize('h', b.floor * 0.4, b.floor - top)
    b.photo('photo', c.photo, { x: 0, y: top, w: b.w, h })
    rowRule(b, 'stripRule', top)
    const y = top + h
    rowRule(b, 'photoRule', y)
    const x = Math.round(b.w * 0.76)
    colRule(b, 'column', x, y)
    const sub = { slot: 'sub', html: c.sub, style: b.type('body', SUB) }
    const box = { x: m, y: y + gap, w: x - m - PAD, h: b.floor - gap * 2 - y }
    const used = b.stack({ ...box, y: box.y + box.h * 0.7, h: box.h * 0.3 }, [sub], 'bottom')
    b.stack({ ...box, h: used.y - (used.h ? 20 : 0) - box.y }, [
      { slot: 'title', html: c.title, style: b.type('cover') }
    ])
    const by = { slot: 'by', html: c.by, style: b.type('body') }
    b.stack({ x: x + PAD, y: y + gap, w: b.w - x - PAD * 2, h: b.floor - gap * 2 - y }, [by], 'bottom')
  }
}
export const COVERS = { 'cover-portrait': portrait, 'cover-photo': photo, 'cover-news': news }
