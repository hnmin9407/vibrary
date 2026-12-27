/** 이름표를 그림 바깥에 놓을 자리를 정한다. 선은 되도록 가로나 세로로 곧고 짧게 긋는다 */
import type { Rect } from '../editor/model/types'
import type { Size } from '../editor/model/geometry'
import { SLIDE_WIDTH } from './config'
import type { Part } from './types'

interface Point {
  x: number
  y: number
}
type Segment = [from: Point, to: Point]
/** 자리를 정한 이름표. x는 align 쪽 끝, y는 글의 가운데. 모두 슬라이드의 좌표 */
export interface Label {
  name: string
  x: number
  y: number
  align: 'left' | 'center' | 'right'
  lines: Segment[]
}
/** 그림이 놓이는 자리와 이름표들 */
interface Arranged {
  page: Size
  figure: Rect
  labels: Label[]
}

/** 슬라이드 끝과의 거리, 글과 선 사이, 그림 밖으로 나온 선의 길이 */
const EDGE = 40
const GAP = 10
const OUT = 28
/** 층을 묶는 괄호: 그림과의 거리, 끝이 꺾인 길이, 위아래 층과 떨어진 거리 */
const BRACKET = { away: 12, tick: 12, inset: 3 }
/** 이웃한 이름 사이 */
const BETWEEN = 12
/** 세로로 긴 그림의 높이 */
const TALLEST = 860

/** 어떤 배치가 나은지 견주는 값. 낮을수록 좋다 */
const COST = { bent: 4, crossed: 300, near: 150, mixed: 200, shrunk: 0.6 }
const NEAR = 12

const SIDES = ['left', 'right', 'top', 'bottom'] as const
type Side = (typeof SIDES)[number]
interface Placed {
  part: Part
  size: Size
  side: Side
}
const isBeside = (side: Side) => side === 'left' || side === 'right'

/** 바라는 자리에서 가장 덜 벗어나면서 겹치지 않는 자리(가운데). wanted는 작은 것부터 */
function spread(wanted: number[], sizes: number[]) {
  const offsets = sizes.map((_, i) =>
    sizes.slice(0, i).reduce((sum, size, at) => sum + (size + sizes[at + 1]) / 2 + BETWEEN, 0)
  )
  const pools: { sum: number; count: number }[] = []
  for (const [i, at] of wanted.entries()) {
    pools.push({ sum: at - offsets[i], count: 1 })
    while (pools.length > 1 && pools.at(-2)!.sum / pools.at(-2)!.count > pools.at(-1)!.sum / pools.at(-1)!.count) {
      const last = pools.pop()!
      pools.at(-1)!.sum += last.sum
      pools.at(-1)!.count += last.count
    }
  }
  return pools.flatMap(({ sum, count }) => Array<number>(count).fill(sum / count)).map((at, i) => at + offsets[i])
}
/** 이름이 놓이는 쪽만 그 이름만큼 비운다 */
function roomFor(placed: Placed[], side: Side) {
  const mine = placed.filter(p => p.side === side)
  if (!mine.length) return EDGE
  return EDGE + Math.max(...mine.map(({ size }) => (isBeside(side) ? size.w : size.h))) + GAP + OUT
}
function labelsOn(side: Side, placed: Placed[], page: Size, figure: Rect) {
  const beside = isBeside(side)
  const targetOf = ({ point, span }: Part): Point => ({
    x: figure.x + point.x * figure.w,
    y: figure.y + (span ? (span[0] + span[1]) / 2 : point.y) * figure.h
  })
  const along = (p: Point) => (beside ? p.y : p.x)
  const mine = placed
    .filter(p => p.side === side)
    .map(p => ({ ...p, target: targetOf(p.part) }))
    .toSorted((a, b) => along(a.target) - along(b.target))
  const lengths = mine.map(({ size }) => (beside ? size.h : size.w))
  const rows = spread(
    mine.map(({ target }) => along(target)),
    lengths
  )
  const out = side === 'left' || side === 'top' ? -1 : 1
  const edge = { left: figure.x, right: figure.x + figure.w, top: figure.y, bottom: figure.y + figure.h }[side]
  return mine.map(({ part, size, target }, i) => {
    const most = (beside ? page.h : page.w) - EDGE / 2 - lengths[i] / 2
    const row = Math.min(most, Math.max(EDGE / 2 + lengths[i] / 2, rows[i]))
    const start = edge + out * OUT
    const from = beside ? { x: start, y: row } : { x: row, y: start }
    const label: Label = {
      name: part.name,
      x: beside ? start + out * GAP : row,
      y: beside ? row : start + out * (GAP / 2 + size.h / 2),
      align: side === 'left' ? 'right' : side === 'right' ? 'left' : 'center',
      lines: part.span ? bracketOf(part.span, from, edge, out, figure) : [[from, target]]
    }
    return {
      label,
      target,
      bent: Math.abs(row - along(target)),
      length: Math.abs((beside ? target.x : target.y) - edge)
    }
  })
}
function bracketOf([top, bottom]: [number, number], from: Point, edge: number, out: number, figure: Rect): Segment[] {
  const inner = edge + out * BRACKET.away
  const x = inner + out * BRACKET.tick
  const [y1, y2] = [figure.y + top * figure.h + BRACKET.inset, figure.y + bottom * figure.h - BRACKET.inset]
  const corners = [
    { x: inner, y: y1 },
    { x, y: y1 },
    { x, y: y2 },
    { x: inner, y: y2 }
  ]
  return [
    [corners[0], corners[1]],
    [corners[1], corners[2]],
    [corners[2], corners[3]],
    [from, { x, y: (y1 + y2) / 2 }]
  ]
}

const turn = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
const cross = ([a, b]: Segment, [c, d]: Segment) => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b)
/** 선에서 p까지의 거리 */
function away(p: Point, [a, b]: Segment) {
  const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length))
  return Math.hypot(p.x - a.x - k * (b.x - a.x), p.y - a.y - k * (b.y - a.y))
}

function tryOut(placed: Placed[], drawn: Size, foot: number) {
  const [left, right, top, bottom] = SIDES.map(side => roomFor(placed, side))
  const scale = Math.min((SLIDE_WIDTH - left - right) / drawn.w, TALLEST / drawn.h)
  const [w, h] = [drawn.w * scale, drawn.h * scale]
  const figure = { x: left + (SLIDE_WIDTH - left - right - w) / 2, y: top, w, h }
  const page = { w: SLIDE_WIDTH, h: Math.round(top + h + Math.max(bottom, foot ? bottom - EDGE + foot : 0)) }
  const all = SIDES.flatMap(side => labelsOn(side, placed, { ...page, h: page.h - foot }, figure))
  let cost = (left + right + top + bottom) * COST.shrunk
  for (const [i, { label, bent, length }] of all.entries()) {
    cost += bent * COST.bent + (placed.find(({ part }) => part.name === label.name)!.part.span ? 0 : length)
    for (const [at, other] of all.entries()) {
      if (at === i) continue
      if (at > i && label.lines.some(a => other.label.lines.some(b => cross(a, b)))) cost += COST.crossed
      if (label.lines.some(line => away(other.target, line) < NEAR)) cost += COST.near
    }
  }
  for (const side of SIDES) {
    const mine = placed.filter(p => p.side === side)
    if (mine.some(p => p.part.span) && mine.some(p => !p.part.span)) cost += COST.mixed
  }
  return { cost, page, figure, labels: all.map(({ label }) => label) }
}
/** drawn: 그려진 부분의 크기, foot: 로고가 놓일 높이. 층은 옆에만, 부위는 네 쪽 모두에 놓아 보고 고른다 */
export function arrange(parts: (Part & { size: Size })[], drawn: Size, foot: number): Arranged {
  const ways = parts.reduce<Placed[][]>(
    (all, { size, ...part }) =>
      all.flatMap(way =>
        SIDES.filter(side => !part.span || isBeside(side)).map(side => [...way, { part, size, side }])
      ),
    [[]]
  )
  return ways.map(way => tryOut(way, drawn, foot)).reduce((best, one) => (one.cost < best.cost ? one : best))
}
