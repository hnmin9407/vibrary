/** 메디컬 삽화 위의 이름표. 그림에 그려 넣지 않고 편집할 수 있는 글과 선으로 놓는다 */
import { DEFAULT_FONT } from '../editor/config'
import { line, shape, text } from '../editor/model/create'
import { clamp, type Size } from '../editor/model/geometry'
import type { El } from '../editor/model/types'
import { escape } from '../editor/richtext'
import { generate, type Request } from '../writing/gemini'
import { list, object } from '../writing/schemas'
import type { Spot } from './types'

/** 그림의 배경이 늘 희므로 색은 디자인을 따르지 않는다 */
const LOOK = { fs: 36, fw: 600, lh: 1.35, color: '#1a2036' }
const EDGE = 48
const LINE = { gap: 14, sw: 2 }
const DOT = 12

const widthOf = (() => {
  const pen = document.createElement('canvas').getContext('2d')!
  return (name: string) => {
    pen.font = `${LOOK.fw} ${LOOK.fs}px "${DEFAULT_FONT}"`
    return pen.measureText(name).width
  }
})()

/** 한쪽에 놓인 이름표들이 겹치지 않게 정한 높이(가운데) */
function rowsOf(wanted: number[], h: number) {
  const step = LOOK.fs * LOOK.lh * 1.2
  const rows: number[] = []
  for (const y of wanted) rows.push(Math.max(y, (rows.at(-1) ?? 0) + step))
  const over = Math.max(0, (rows.at(-1) ?? 0) - (h - step))
  return rows.map(y => Math.max(step / 2, y - over))
}
/** 가까운 쪽 가장자리에 이름을 놓고 가리킬 곳까지 선을 긋는다 */
export function labelEls(spots: Spot[], { w, h }: Size): El[] {
  const sideEls = (side: 'left' | 'right') => {
    const mine = spots.filter(({ x }) => x < 0.5 === (side === 'left')).toSorted((a, b) => a.y - b.y)
    const rows = rowsOf(
      mine.map(({ y }) => y * h),
      h
    )
    return mine.flatMap(({ name, x, y }, i): El[] => {
      const inward = side === 'left' ? 1 : -1
      const edge = side === 'left' ? EDGE : w - EDGE
      const start = edge + inward * (widthOf(name) + LINE.gap)
      const at = { x: clamp(x * w, DOT, w - DOT), y: clamp(y * h, DOT, h - DOT) }
      const { color, ...letters } = LOOK
      return [
        line(start, rows[i], at.x - start, at.y - rows[i], { stroke: color, sw: LINE.sw }),
        shape('ellipse', at.x - DOT / 2, at.y - DOT / 2, DOT, DOT, { fill: color }),
        text(escape(name), edge, rows[i] - (LOOK.fs * LOOK.lh) / 2, {
          ...letters,
          color,
          ff: DEFAULT_FONT,
          align: side
        })
      ]
    })
  }
  return [...sideEls('left'), ...sideEls('right')]
}

/** Gemini가 자리를 적는 눈금 */
const SCALE = 1000
interface Found {
  parts: { name: string; box_2d: number[] }[]
}
const request = (picture: string, names: string[]): Request => ({
  task: 'shots',
  picture,
  system: '의학 삽화에서 부위의 자리를 찾는다. 보이지 않거나 확실하지 않은 부위는 답에서 뺀다.',
  schema: object({
    parts: list(
      object({
        name: { type: 'string', enum: names },
        box_2d: list({ type: 'integer' }, { minItems: 4, maxItems: 4 })
      })
    )
  }),
  input: `다음 부위를 찾아 그 부위만 꼭 맞게 감싸는 상자를 적는다: ${names.join(', ')}
box_2d는 [ymin, xmin, ymax, xmax]이고 0~${SCALE}으로 적는다. 부위마다 한 번만 적는다.`
})
/** 이름을 붙일 곳을 그림에서 찾는다. 찾지 못한 것은 뺀다 */
export async function findSpots(picture: string, names: string[], signal: AbortSignal): Promise<Spot[]> {
  if (!names.length) return []
  const { parts } = await generate<Found>(request(picture, names), signal)
  return names.flatMap(name => {
    const box = parts.find(p => p.name === name)?.box_2d
    if (box?.length !== 4 || !box.every(n => n >= 0 && n <= SCALE)) return []
    const [top, left, bottom, right] = box
    return [{ name, x: (left + right) / 2 / SCALE, y: (top + bottom) / 2 / SCALE }]
  })
}
