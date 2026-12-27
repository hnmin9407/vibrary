/** 아이콘 칸 */
import { color } from '../../theme'
import { inset } from '../../geometry'
import { BOLD, pair, part, POINT, put } from '../parts'
import type { Plan } from '../types'
import { cells, colRule, iconCell, keyed, leftColumn, open, PAD, rowRule, textIn } from './parts'

const causes: Plan = {
  name: '왼쪽 제목 단, 오른쪽 아이콘 줄',
  build(b, c) {
    cells(b, leftColumn(b, c, 0.435), c.items, 1, (cell, item) => {
      const size = Math.min(80, cell.h * 0.46)
      const x = cell.x + b.mood.margin
      b.icon('icon', item.icon, x, cell.y + (cell.h - size) / 2, size, { color: color('ink'), sw: 1 })
      const left = x + 80 + 40
      b.stack({ x: left, y: cell.y + 10, w: b.w - left - PAD / 2, h: cell.h - 20 }, pair(b, item), 'center')
    })
  }
}

const summary: Plan = {
  name: '바둑판 아이콘 칸',
  build(b, c) {
    cells(b, open(b, c), c.items, b.cols(2, c.items), (cell, item) => {
      iconCell(b, cell, item, keyed(b, 'title', item.title, 'body', item.body))
    })
  }
}

const decision: Plan = {
  name: '좌우 대비 칸',
  build(b, c) {
    const area = open(b, c)
    const top = Math.min(area.h * 0.46, 300)
    const half = b.w / 2
    const sides = [
      { x: 0, tone: color('ink'), glyph: 'House', head: 'headA', slot: 'title' },
      { x: half, tone: color('mainText'), glyph: 'Hospital', head: 'headB', slot: 'body' }
    ] as const
    for (const { x, tone, glyph, head } of sides) {
      const box = inset(textIn(b, { ...area, x, w: half, h: top }), 0, 6)
      const size = Math.min(84, box.h * 0.4)
      b.icon(`${head}Icon`, glyph, box.x, box.y, size, { color: tone, sw: 1 })
      const style = b.type('title', { color: tone })
      put(b, { ...box, y: box.y + size + 10, h: box.h - size - 10 }, { slot: head, html: c[head], style }, 'bottom')
    }
    rowRule(b, 'nameRule', area.y + top)
    cells(b, { ...area, y: area.y + top, h: area.h - top }, c.items, 1, (cell, item) => {
      for (const { x, slot } of sides)
        put(b, textIn(b, { ...cell, x, w: half }, 6), { slot, html: item[slot], style: b.type('item') })
    })
    colRule(b, 'column', half, area.y, area.h)
  }
}

const avoid: Plan = {
  name: '바둑판 금지 칸',
  build(b, c) {
    cells(b, open(b, c), c.items, b.cols(3, c.items), (cell, item) => {
      iconCell(b, cell, item, [{ slot: 'title', html: item.title, style: b.type('item', BOLD) }])
      const size = Math.min(44, cell.h * 0.2)
      b.icon('mark', 'X', cell.x + cell.w - PAD - size, cell.y + PAD, size, { color: color('mainText'), sw: 1.4 })
    })
  }
}

const prevention: Plan = {
  name: '나란한 긴 아이콘 칸',
  build(b, c) {
    cells(b, open(b, c), c.items, c.items.length, (cell, item) => iconCell(b, cell, item, pair(b, item)))
  }
}

const checklist: Plan = {
  name: '왼쪽 체크 칸 목록',
  build(b, c) {
    const split = 0.135
    const checked = Math.ceil(c.items.length / 2)
    cells(b, open(b, c), c.items, 1, (cell, item, i) => {
      const size = Math.min(44, cell.h * 0.5)
      const box = { x: b.mood.margin, y: cell.y + (cell.h - size) / 2, w: size, h: size }
      const on = i < checked
      b.rect('box', box, on ? color('main') : null, on ? {} : { stroke: color('sub'), sw: 1 })
      if (on) b.icon('tick', 'Check', box.x + 6, box.y + 6, size - 12, { color: color('onMain'), sw: 2 })
      colRule(b, 'boxRule', cell.w * split, cell.y, cell.h)
      put(b, textIn(b, part(cell, split, 1), 6), { slot: 'title', html: item.title, style: b.type('item') })
    })
  }
}

const symptoms: Plan = {
  name: '왼쪽 제목 단, 오른쪽 이름과 설명',
  build(b, c) {
    cells(b, leftColumn(b, c, 0.435), c.items, 1, (cell, item) => {
      b.stack(textIn(b, cell, 10), pair(b, item), 'center')
    })
  }
}

const myth: Plan = {
  name: '왼쪽 큰 표시, 오른쪽 글 줄',
  build(b, c) {
    const split = 0.24
    cells(b, open(b, c), c.items, 1, (cell, item) => {
      const yes = item.mark !== 'X'
      const size = Math.min(cell.h * 0.5, 120)
      const x = (cell.w * split - size) / 2
      const tone = color(yes ? 'mainText' : 'ink')
      b.icon('mark', item.mark, x, cell.y + (cell.h - size) / 2, size, { color: tone, sw: 1 })
      colRule(b, 'markRule', cell.w * split, cell.y, cell.h)
      b.stack(textIn(b, part(cell, split, 1), 12), pair(b, item), 'center')
    })
  }
}

const qna: Plan = {
  name: '왼쪽 질문, 오른쪽 답 줄',
  build(b, c) {
    const split = 0.46
    cells(b, open(b, c), c.items, 1, (cell, item) => {
      const title = { slot: 'title', html: item.title, style: b.type('item', BOLD) }
      put(b, textIn(b, part(cell, 0, split), 12), title)
      colRule(b, 'answerRule', cell.w * split, cell.y, cell.h)
      const lines = [
        { slot: 'body', html: item.body, style: b.type('body', { ...BOLD, ...POINT }) },
        { slot: 'extra', html: item.extra, style: b.type('body'), gap: 4 }
      ]
      b.stack(textIn(b, part(cell, split, 1), 12), lines, 'center')
    })
  }
}
export const BOARDS = { causes, summary, decision, avoid, prevention, checklist, symptoms, myth, qna }
