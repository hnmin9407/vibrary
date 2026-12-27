/**
 * 레이아웃 기호. 36×36 칸에 그린다. 상자는 색 면으로, 그 안의 요소는 가는 선으로 나타낸다.
 * photo는 사진, card는 카드, line은 글과 아이콘, 이음선이다.
 * 나란한 것은 split으로 똑같이 나눈 자리에 놓는다. 가장자리에서 5칸을 비운다.
 */
export interface Glyph {
  card?: string
  photo?: string
  line?: string
}
interface Cell {
  at: number
  size: number
  mid: number
}

/** from부터 to까지를 같은 크기와 같은 간격으로 나눈다 */
const split = (from: number, to: number, count: number, gap: number): Cell[] => {
  const size = (to - from - gap * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => {
    const at = from + i * (size + gap)
    return { at, size, mid: at + size / 2 }
  })
}
const TWO_COLS = split(5, 31, 2, 4)
const THREE_COLS = split(5, 31, 3, 2.5)
const FOUR_COLS = split(5, 31, 4, 2)
/** 제목 아래를 나눈 줄 */
const TWO_ROWS = split(11, 31, 2, 4)
const THREE_ROWS = split(11, 31, 3, 2.5)
/** 제목이 없을 때 전체를 나눈 줄 */
const FULL_ROWS = split(5, 31, 3, 4)
const SMALL_ROWS = split(13, 31, 3, 3)

const row = (from: number, to: number, ...ys: number[]) => ys.map(y => `M${from} ${y}H${to}`).join('')
const col = (x: number, from: number, to: number) => `M${x} ${from}V${to}`
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`
const dot = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
/** 가운데에서 각도와 거리로 정한 점 */
const around = (angle: number, r: number) => [18 + r * Math.sin(angle), 18 - r * Math.cos(angle)] as const
const arc = (from: number, to: number, r: number) =>
  `M${around(from, r).join(' ')}A${r} ${r} 0 0 1 ${around(to, r).join(' ')}`
/** 한 바퀴를 똑같이 나눈 각도 */
const turns = (count: number) => Array.from({ length: count }, (_, i) => (i * 2 * Math.PI) / count)

/** 작은 칸 안의 글을 나타내는 짧은 선 */
const mark = (x: number, y: number) => row(x - 1.5, x + 1.5, y)

const each = <T>(list: T[], draw: (value: T) => string) => list.map(draw).join('')
const grid = (cols: Cell[], rows: Cell[], draw: (c: Cell, r: Cell) => string) =>
  each(rows, r => each(cols, c => draw(c, r)))
const under = (c: Cell, ...ys: number[]) => row(c.at, c.at + c.size, ...ys)

/** 원과 이음선 사이를 띄우는 각도 */
const ARC_GAP = 0.38
const RIGHT_PHOTO = box(20, 0, 16, 36)
const TITLE = row(12, 24, 6)
const LEFT_TITLE = row(5, 15, 6) + row(5, 12, 11)

export const LAYOUT_GLYPHS: Record<string, Glyph> = {
  'cover-portrait': { photo: RIGHT_PHOTO, line: row(5, 15, 15.5) + row(5, 12, 20.5) },
  'cover-photo': { photo: box(0, 18, 36, 18), line: row(5, 20, 6.5) + row(5, 14, 11.5) },
  'cover-news': { photo: box(0, 22, 36, 14), line: row(5, 31, 6) + row(10, 26, 11) + row(13, 23, 16) },

  definition: { photo: box(5, 11, 26, 14), line: TITLE + row(12, 24, 31) },
  layers: { photo: box(5, 11, 13, 20), line: TITLE + each(THREE_ROWS, r => row(22, 31, r.mid)) },
  causes: { line: TITLE + each(FOUR_COLS, c => dot(c.mid, 18, 2.5)) + each(FOUR_COLS, c => under(c, 26)) },
  habits: {
    card: grid(TWO_COLS, TWO_ROWS, (c, r) => box(c.at, r.at, c.size, r.size)),
    photo: grid(TWO_COLS, TWO_ROWS, (c, r) => box(c.at, r.at, 4, r.size)),
    line: TITLE + grid(TWO_COLS, TWO_ROWS, (c, r) => row(c.at + 6, c.at + 9, r.mid))
  },
  around: {
    photo: dot(18, 18, 5),
    card: each(turns(6), a => dot(...around(a, 11), 3)),
    line: each(turns(6), a => mark(...around(a, 11)))
  },
  cycle: {
    card: each(turns(5), a => dot(...around(a, 11), 3.5)),
    line:
      each(turns(5), a => mark(...around(a, 11))) +
      each(turns(5), a => arc(a + ARC_GAP, a + (2 * Math.PI) / 5 - ARC_GAP, 11))
  },

  checklist: {
    line: TITLE + each(THREE_ROWS, r => box(5, r.at, 5, 5)) + each(THREE_ROWS, r => row(14, 31, r.mid))
  },
  symptoms: {
    card: each(THREE_ROWS, r => box(5, r.at, 9, r.size)),
    line: TITLE + each(THREE_ROWS, r => row(7.5, 11.5, r.mid)) + each(THREE_ROWS, r => row(18, 31, r.mid))
  },
  signs: {
    photo: RIGHT_PHOTO,
    line: LEFT_TITLE + each([19, 25, 31], y => dot(6, y, 1)) + row(10, 15, 19, 25, 31)
  },
  stages: { photo: THREE_COLS.map((c, i) => box(c.at, 21 - i * 5, c.size, 10 + i * 5)).join(''), line: TITLE },
  similar: {
    photo: each(THREE_COLS, c => box(c.at, 11, c.size, 8)),
    line: TITLE + each(THREE_COLS, c => under(c, 25, 31))
  },

  about: { photo: box(0, 11, 18, 25), line: TITLE + each(THREE_ROWS, r => row(22, 31, r.mid)) },
  process: {
    photo: each(THREE_COLS, c => box(c.at, 11, c.size, 14)),
    line: TITLE + each(THREE_COLS, c => under(c, 31))
  },
  steps: {
    line: TITLE + each(THREE_ROWS, r => dot(6.5, r.mid, 1.5)) + each(THREE_ROWS, r => row(12, 31, r.mid))
  },
  journey: {
    photo: each([7, 18, 29], y => dot(20, y, 3.5)),
    line:
      col(13, 0, 36) + row(4, 9, 6) + row(4, 7, 11) + row(27, 31, 7, 18, 29) + col(20, 11.5, 13.5) + col(20, 22.5, 24.5)
  },
  principle: {
    photo: each(THREE_COLS, c => dot(c.mid, 18, 3.8)),
    line: TITLE + each(THREE_COLS, c => under(c, 27))
  },
  reasons: {
    photo: dot(18, 18, 5.5),
    card: each([5, 23], y => box(5, y, 9, 8) + box(22, y, 9, 8)),
    line: each([9, 27], y => row(7.5, 11.5, y) + row(24.5, 28.5, y))
  },
  device: { photo: box(20, 0, 16, 15), line: LEFT_TITLE + row(5, 31, 19, 25, 31) },
  audience: { photo: each([15, 27], y => each(THREE_COLS, c => dot(c.mid, y, 3.8))), line: TITLE },

  summary: {
    card: grid(TWO_COLS, TWO_ROWS, (c, r) => box(c.at, r.at, c.size, r.size)),
    line: TITLE + grid(TWO_COLS, TWO_ROWS, (c, r) => dot(c.mid, r.mid, 1.5))
  },
  schedule: {
    card: each(THREE_COLS, c => box(c.at, 13, c.size, 18)),
    line:
      each(THREE_COLS, c => dot(c.mid, 6.5, 1.5)) +
      row(10, 16, 6.5) +
      row(20, 26, 6.5) +
      each([19, 25], y => each(THREE_COLS, c => mark(c.mid, y)))
  },
  versus: { photo: each(TWO_COLS, c => dot(c.mid, 12, 5.5)), line: row(5, 31, 25, 31) },
  types: {
    photo: each(TWO_COLS, c => box(c.at, 11, c.size, 14)),
    line: TITLE + each(TWO_COLS, c => under(c, 31))
  },
  table: {
    card: box(5, 5, 26, 6.5),
    line: row(8, 14, 8.25) + row(21.5, 27.5, 8.25) + row(5, 31, 18, 24.5, 31) + col(18, 11.5, 31)
  },

  myth: {
    card: each(THREE_ROWS, r => box(13, r.at, 18, r.size)),
    line: TITLE + each(THREE_ROWS, r => dot(7.5, r.mid, 2)) + each(THREE_ROWS, r => row(16, 26, r.mid))
  },
  decision: {
    card: each(TWO_COLS, c => box(c.at, 11, c.size, 20)),
    line: TITLE + each(TWO_COLS, c => row(c.at + 3, c.at + 8, 16, 21, 26))
  },
  cautions: {
    photo: grid(TWO_COLS, TWO_ROWS, (c, r) => box(c.at, r.at, c.size, 5)),
    line: TITLE + grid(TWO_COLS, TWO_ROWS, (c, r) => under(c, r.at + 7.5))
  },
  avoid: {
    line: TITLE + each([15, 27], y => each(THREE_COLS, c => dot(c.mid, y, 3.5) + `M${c.mid - 2.5} ${y - 2.5}l5 5`))
  },
  dodont: {
    photo: each([5, 21], x => each(SMALL_ROWS, r => box(x, r.at, 4, r.size))),
    line: 'M8 6.5l2 2 4-4M24 4.5l4 4M28 4.5l-4 4' + each([5, 21], x => each(SMALL_ROWS, r => row(x + 6, x + 10, r.mid)))
  },
  recovery: {
    line: each([7, 18, 29], y => dot(7, y, 2)) + row(14, 31, 7, 18, 29) + col(7, 9, 16) + col(7, 20, 27)
  },
  prevention: {
    card: each(THREE_COLS, c => box(c.at, 11, c.size, 20)),
    line: TITLE + each(THREE_COLS, c => dot(c.mid, 17.5, 1.5)) + each(THREE_COLS, c => mark(c.mid, 25))
  },
  order: {
    photo: each(THREE_ROWS, r => box(5, r.at, 10, r.size)),
    line: TITLE + each(THREE_ROWS, r => row(19, 31, r.mid))
  },

  answer: { card: box(5, 5, 26, 26), photo: box(20, 16, 8, 12), line: row(9, 21, 10) + row(9, 16, 17, 22, 27) },
  qna: {
    card: each(FULL_ROWS, r => box(5, r.at, 26, r.size)),
    line: each(FULL_ROWS, r => `M24 ${r.mid - 1}l2 2 2-2`) + each(FULL_ROWS, r => row(9, 19, r.mid))
  },
  message: {
    photo: RIGHT_PHOTO,
    line: 'M8 6c-2 0-3 1.5-3 4h3v-3M14 6c-2 0-3 1.5-3 4h3v-3' + row(5, 15, 18) + row(5, 12, 23)
  },
  'end-summary': {
    card: each(THREE_ROWS, r => box(5, r.at, 26, r.size)),
    line: TITLE + each(THREE_ROWS, r => row(11, 25, r.mid))
  },
  blank: { line: 'M18 13v10M13 18h10' }
}
