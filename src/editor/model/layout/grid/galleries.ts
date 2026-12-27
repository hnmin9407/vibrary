/** 사진 여러 장 */
import { WEIGHT_LIGHT } from '../../../config'
import { bottom, inset, right } from '../../geometry'
import { color } from '../../theme'
import { BOLD, CENTER, pair, part, put, SUB } from '../parts'
import type { Plan } from '../types'
import { cells, colRule, numeral, open, PAD, photoCell, rowRule, textIn } from './parts'

const habits: Plan = {
  name: '엇갈린 사진과 글',
  photoEdges: ['e', 'w'],
  build(b, c) {
    const cols = b.cols(2, c.items)
    cells(b, open(b, c), c.items, cols, (cell, item, i) => {
      const w = b.photoSize('w', cell.w / 2, cell.w)
      const flip = Math.floor(i / cols) % 2 === 1
      const x = flip ? right(cell) - w : cell.x
      b.photo('photo', item.photo, { ...cell, x, w })
      colRule(b, 'photoRule', flip ? x : x + w, cell.y, cell.h)
      const text = { ...cell, x: flip ? cell.x : x + w, w: cell.w - w }
      b.stack(inset(text, PAD - 4, PAD), pair(b, item))
    })
  }
}

const VALUES = ['body', 'extra', 'more'] as const
const similar: Plan = {
  name: '맞붙은 사진, 아래 비교 칸',
  photoEdges: ['s'],
  build(b, c) {
    const area = open(b, c)
    const photo = b.photoSize('h', area.h * 0.36, area.h)
    const y = area.y + photo
    const name = Math.min(84, (area.h - photo) * 0.24)
    const row = (area.h - photo - name) / VALUES.length
    cells(b, area, c.items, c.items.length, (cell, item) => {
      b.photo('photo', item.photo, { ...cell, h: photo })
      const title = { slot: 'title', html: item.title, style: b.type('item', BOLD) }
      put(b, textIn(b, { ...cell, y, h: name }, 6), title)
      VALUES.forEach((slot, i) => {
        const box = textIn(b, { ...cell, y: y + name + row * i, h: row }, 6)
        put(b, box, { slot, html: item[slot], style: b.type('body') })
      })
    })
    rowRule(b, 'photoRule', y)
    VALUES.forEach((slot, i) => rowRule(b, `rule-${slot}`, y + name + row * i))
  }
}

const process: Plan = {
  name: '위 번호와 글, 아래 맞붙은 사진',
  photoEdges: ['n'],
  build(b, c) {
    cells(b, open(b, c), c.items, c.items.length, (cell, item, i) => {
      const text = photoCell(b, item.photo, cell, 'bottom', 290)
      b.stack(textIn(b, text, 20), [numeral(b, i), ...pair(b, item)])
    })
  }
}

const audience: Plan = {
  name: '세 칸씩 맞붙은 사진',
  photoEdges: ['s'],
  build(b, c) {
    cells(b, open(b, c), c.items, b.cols(3, c.items), (cell, item) => {
      const text = photoCell(b, item.photo, cell, 'top', 82)
      put(b, inset(text, PAD - 6, 6), { slot: 'title', html: item.title, style: b.type('body', BOLD) })
    })
  }
}

const versus: Plan = {
  name: '맞붙은 두 사진, 아래 비교 표',
  photoEdges: ['s'],
  build(b, c) {
    const area = open(b, c)
    const rows = c.items.length + 1
    const photo = b.photoSize('h', area.h - rows * Math.min(80, (area.h * 0.62) / rows), area.h)
    const half = b.w / 2
    b.photo('photo', c.photo, { ...area, w: half, h: photo })
    b.photo('photoB', c.photoB, { ...area, x: half, w: half, h: photo })
    colRule(b, 'photoColumn', half, area.y, photo)
    const size = Math.min(104, photo * 0.5)
    const mark = { x: half - size / 2, y: area.y + (photo - size) / 2, w: size, h: size }
    b.rect('mark', mark, color('paper'))
    put(b, mark, { slot: 'versus', html: 'VS', style: b.type('item', { fw: WEIGHT_LIGHT, ...CENTER }) })
    const y = area.y + photo
    const row = (area.h - photo) / rows
    const [left, middle, last] = [part(area, 0, 0.42), part(area, 0.42, 0.62), part(area, 0.62, 1)]
    put(b, textIn(b, { ...left, y, h: row }, 4), { slot: 'headA', html: c.headA, style: b.type('item', BOLD) })
    put(b, textIn(b, { ...last, y, h: row }, 4), { slot: 'headB', html: c.headB, style: b.type('item', BOLD) })
    rowRule(b, 'photoRule', y)
    rowRule(b, 'nameRule', y + row)
    colRule(b, 'columnA', middle.x, y, area.h - photo)
    colRule(b, 'columnB', last.x, y, area.h - photo)
    cells(b, { ...area, y: y + row, h: row * c.items.length }, c.items, 1, (cell, item) => {
      const at = ({ x, w }: typeof cell) => textIn(b, { ...cell, x, w }, 4)
      put(b, at(left), { slot: 'body', html: item.body, style: b.type('body') })
      put(b, at(middle), { slot: 'title', html: item.title, style: b.type('body', SUB) })
      put(b, at(last), { slot: 'extra', html: item.extra, style: b.type('body') })
    })
  }
}

const types: Plan = {
  name: '위아래로 엇갈린 큰 사진',
  photoEdges: ['n', 's'],
  build(b, c) {
    cells(b, open(b, c), c.items, c.items.length, (cell, item, i) => {
      const text = photoCell(b, item.photo, cell, i % 2 ? 'bottom' : 'top', 200)
      b.stack(textIn(b, text, 20), pair(b, item), 'center')
    })
  }
}

const cautions: Plan = {
  name: '바둑판 칸, 아래 사진',
  photoEdges: ['n'],
  build(b, c) {
    cells(b, open(b, c), c.items, b.cols(2, c.items), (cell, item, i) => {
      const text = textIn(b, photoCell(b, item.photo, cell, 'bottom', 128), 14)
      const number = {
        slot: 'number',
        html: String(i + 1),
        style: b.type('item', { fw: WEIGHT_LIGHT, align: 'right' })
      }
      put(b, { ...text, x: right(text) - 60, w: 50 }, number)
      const [title, body] = pair(b, item)
      b.stack({ ...text, w: text.w - 70 }, [title, { ...body, gap: 0 }], 'center')
    })
  }
}

const order: Plan = {
  name: '번호 줄, 오른쪽 맞붙은 사진',
  photoEdges: ['w'],
  build(b, c) {
    const split = 0.17
    cells(b, open(b, c), c.items, 1, (cell, item, i) => {
      const w = b.photoSize('w', cell.w * 0.36, cell.w * (1 - split))
      const x = right(cell) - w
      b.photo('photo', item.photo, { ...cell, x, w })
      put(b, textIn(b, part(cell, 0, split), 4), numeral(b, i))
      colRule(b, 'numberRule', cell.w * split, cell.y, cell.h)
      colRule(b, 'photoRule', x, cell.y, cell.h)
      const text = { ...cell, x: cell.w * split, w: x - cell.w * split }
      b.stack(textIn(b, text, 10), pair(b, item), 'center')
    })
  }
}

const dodont: Plan = {
  name: '좌우로 나눈 사진 줄',
  photoEdges: ['e'],
  build(b, c) {
    const area = open(b, c)
    const top = Math.min(112, area.h * 0.2)
    const half = b.w / 2
    const sides = [
      { x: 0, tone: color('mainText'), icon: 'Check', head: 'headA', slot: 'title', photo: 'photo' },
      { x: half, tone: color('ink'), icon: 'X', head: 'headB', slot: 'body', photo: 'photoB' }
    ] as const
    for (const { x, tone, icon, head } of sides) {
      const box = textIn(b, { ...area, x, w: half, h: top }, 8)
      b.icon(`${head}Icon`, icon, box.x, box.y + (box.h - 40) / 2, 40, { color: tone, sw: 1.4 })
      const style = b.type('item', { ...BOLD, color: tone })
      put(b, { ...box, x: box.x + 56, w: box.w - 56 }, { slot: head, html: c[head], style })
    }
    rowRule(b, 'nameRule', area.y + top)
    const rows = { ...area, y: area.y + top, h: bottom(area) - area.y - top }
    cells(b, rows, c.items, 1, (cell, item) => {
      const w = b.photoSize('w', Math.min(200, cell.h), half)
      for (const { x, slot, photo } of sides) {
        b.photo(photo, item[photo], { ...cell, x, w })
        colRule(b, `${photo}Rule`, x + w, cell.y, cell.h)
        const text = textIn(b, { ...cell, x: x + w, w: half - w }, 10)
        put(b, text, { slot, html: item[slot], style: b.type('body', BOLD) })
      }
    })
    colRule(b, 'column', half, area.y, area.h)
  }
}
export const GALLERIES = { habits, similar, process, audience, versus, types, cautions, order, dodont }
