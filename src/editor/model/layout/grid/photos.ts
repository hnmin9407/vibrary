/** 사진 한 장 */
import { WEIGHT_LIGHT } from '../../../config'
import { bottom, inset, right } from '../../geometry'
import { color } from '../../theme'
import { BOLD, pair, part, POINT, put, SUB } from '../parts'
import type { Plan } from '../types'
import { cells, colRule, footRow, headline, numeral, open, PAD, rowRule, textIn } from './parts'

const definition: Plan = {
  name: '큰 제목, 넓은 사진, 아래 두 칸',
  photoEdges: ['s'],
  build(b, c) {
    const title = b.stack({ x: b.mood.margin, y: b.top, w: b.w - b.mood.margin * 2, h: b.h * 0.3 }, [
      { slot: 'lead', html: c.lead, style: b.type('item', SUB) },
      { slot: 'title', html: c.title, style: b.type('cover'), gap: 4 }
    ])
    const y = Math.round(bottom(title) + b.mood.gap)
    const room = b.floor - y
    const end = y + b.photoSize('h', room - 170, room)
    b.photo('photo', c.photo, { x: 0, y, w: b.w, h: end - y })
    rowRule(b, 'headRule', y)
    rowRule(b, 'photoRule', end)
    const below = { x: 0, y: end, w: b.w, h: b.floor - end }
    const split = 0.64
    put(b, textIn(b, part(below, 0, split), 16), { slot: 'sub', html: c.sub, style: b.type('body') })
    colRule(b, 'column', b.w * split, end)
    put(b, textIn(b, part(below, split, 1), 16), { slot: 'foot', html: c.foot, style: b.type('body', BOLD) })
  }
}

const layers: Plan = {
  name: '왼쪽 사진, 선으로 짚는 칸',
  photoEdges: ['e'],
  build(b, c) {
    const area = open(b, c)
    const w = b.photoSize('w', b.w * 0.54, b.w)
    b.photo('photo', c.photo, { ...area, w })
    colRule(b, 'photoRule', w, area.y, area.h)
    const x = w - 90
    b.list({ ...area, x, w: b.w - x }, c.items, {}, (cell, item, i) => {
      const box = { ...cell, x: w, w: right(cell) - w }
      const y = cell.y + cell.h / 2
      b.rect('dot', { x: x - 6, y: y - 6, w: 12, h: 12 }, color('white'), { kind: 'ellipse' })
      b.line('pointer', x, Math.floor(y) + 0.5, 90, 0, color('white'), { sw: 1 })
      b.stack(textIn(b, box, 12), pair(b, item), 'center')
      if (i) rowRule(b, 'rule', cell.y, w, box.w)
    })
  }
}

const signs: Plan = {
  name: '오른쪽 세로 사진, 왼쪽 칸 목록',
  photoEdges: ['w'],
  build(b, c) {
    const { margin: m } = b.mood
    const w = b.photoSize('w', b.w * 0.42, b.w)
    const x = b.w - w
    b.photo('photo', c.photo, { x, y: 0, w, h: b.floor })
    colRule(b, 'column', x)
    const y = headline(b, c, { x: m, w: x - m - PAD })
    rowRule(b, 'headRule', y, 0, x)
    cells(b, { x: 0, y, w: x, h: footRow(b, c.foot, x) - y }, c.items, 1, (cell, item) => {
      b.stack(textIn(b, cell, 10), pair(b, item), 'center')
    })
  }
}

const about: Plan = {
  name: '왼쪽 사진, 아래 나란한 이름 칸',
  photoEdges: ['e'],
  build(b, c) {
    const y = headline(b, { lead: c.lead, title: c.title })
    const cols = Math.min(4, Math.max(1, c.items.length))
    const row = 100
    const end = b.floor - Math.ceil(c.items.length / cols) * row
    const w = b.photoSize('w', b.w * 0.56, b.w)
    b.photo('photo', c.photo, { x: 0, y, w, h: end - y })
    rowRule(b, 'headRule', y)
    colRule(b, 'column', w, y, end - y)
    const text = textIn(b, { x: w, y, w: b.w - w, h: end - y }, PAD + 6)
    const used = b.stack({ ...text, h: text.h * 0.6 }, [{ slot: 'sub', html: c.sub, style: b.type('body', SUB) }])
    const rest = { ...text, y: bottom(used) + 20, h: bottom(text) - bottom(used) - 20 }
    b.stack(rest, [{ slot: 'foot', html: c.foot, style: b.type('body') }], 'bottom')
    rowRule(b, 'listRule', end)
    cells(b, { x: 0, y: end, w: b.w, h: b.floor - end }, c.items, cols, (cell, item) => {
      put(b, textIn(b, cell, 8), { slot: 'title', html: item.title, style: b.type('body', BOLD) })
    })
  }
}

const device: Plan = {
  name: '오른쪽 위 사진, 아래 번호 줄',
  photoEdges: ['s', 'w'],
  build(b, c) {
    const { margin: m } = b.mood
    const w = b.photoSize('w', b.w * 0.44, b.w)
    const x = b.w - w
    const text = headline(b, c, { x: m, w: x - m - PAD })
    const y = Math.round(Math.max(b.photoSize('h', b.h * 0.42, b.h), text))
    b.photo('photo', c.photo, { x, y: 0, w, h: y })
    rowRule(b, 'photoRule', y)
    const split = 0.17
    cells(b, { x: 0, y, w: b.w, h: b.floor - y }, c.items, 1, (cell, item, i) => {
      put(b, textIn(b, part(cell, 0, split), 4), numeral(b, i))
      colRule(b, 'numberRule', cell.w * split, cell.y, cell.h)
      b.stack(textIn(b, part(cell, split, 1), 10), pair(b, item), 'center')
    })
  }
}

const answer: Plan = {
  name: '큰 질문과 네 칸',
  photoEdges: ['w'],
  build(b, c) {
    const { margin: m } = b.mood
    const strip = 96
    const top = b.ceil + strip
    const half = { y: b.ceil, h: strip, w: b.w / 2 - m - PAD }
    put(b, { ...half, x: m }, { slot: 'title', html: c.title, style: b.type('body', BOLD) })
    const lead = b.type('body', { ...SUB, align: 'right' })
    put(b, { ...half, x: b.w / 2 + PAD }, { slot: 'lead', html: c.lead, style: lead })
    const end = footRow(b, c.foot)
    const area = { x: 0, y: top, w: b.w, h: end - top }
    const w = b.photoSize('w', b.w * 0.4, b.w)
    const [x, y] = [b.w - w, Math.round(top + area.h * 0.58)]
    b.photo('photo', c.photo, { x, y: top, w, h: y - top })
    const ask = textIn(b, { x: 0, y: top, w: x, h: y - top })
    const sub = { slot: 'sub', html: c.sub, style: b.type('body', SUB) }
    const { h: used } = b.stack({ ...ask, y: ask.y + ask.h * 0.7, h: ask.h * 0.3 }, [sub], 'bottom')
    b.list(area, c.items, {}, (cell, item) => {
      const left = { ...cell, w: x }
      b.stack({ ...ask, h: ask.h - used - (used ? 20 : 0) }, [
        { slot: 'q', html: 'Q', style: b.type('title', { fw: WEIGHT_LIGHT, ...POINT }) },
        { slot: 'title', html: item.title, style: b.type('title'), gap: 16 }
      ])
      const below = { y, h: end - y }
      const body = { slot: 'body', html: item.body, style: b.type('item', BOLD) }
      put(b, textIn(b, { ...left, ...below }), body, 'top')
      const extra = { slot: 'extra', html: item.extra, style: b.type('body', SUB) }
      put(b, textIn(b, { ...below, x, w }), extra, 'top')
    })
    rowRule(b, 'headRule', top)
    rowRule(b, 'photoRule', y)
    colRule(b, 'column', x, top, area.h)
  }
}

const message: Plan = {
  name: '왼쪽 세로 사진, 오른쪽 인용',
  photoEdges: ['e'],
  logo: 'topRight',
  build(b, c) {
    const x = b.photoSize('w', b.w * 0.42, b.w)
    b.photo('photo', c.photo, { x: 0, y: 0, w: x, h: b.floor })
    colRule(b, 'column', x)
    const sign = b.floor - 150
    const text = inset({ x, y: 0, w: b.w - x, h: b.floor }, PAD + 6, 0)
    const y = b.top + b.mood.gap / 2
    b.stack({ ...text, y, h: sign - PAD - y }, [
      { slot: 'quote', html: '“', style: b.type('cover', { ...POINT, lh: 0.8 }) },
      { slot: 'title', html: c.title, style: b.type('title') },
      { slot: 'sub', html: c.sub, style: b.type('body', SUB), gap: 34 }
    ])
    rowRule(b, 'signRule', sign, x)
    b.stack(
      { ...text, y: sign + 16, h: b.floor - sign - 32 },
      [
        { slot: 'tag', html: c.tag, style: b.type('body', SUB) },
        { slot: 'by', html: c.by, style: b.type('body', BOLD) }
      ],
      'center'
    )
  }
}
export const PHOTOS = { definition, layers, signs, about, device, answer, message }
