/** 이름을 붙일 부위와 층이 그림의 어디에 있는지 찾는다 */
import { generate, type Request } from '../writing/ai'
import { list, object } from '../writing/schemas'
import type { Part } from './types'

/** Gemini가 자리를 적는 눈금 */
const SCALE = 1000
interface Found {
  parts: { name: string; kind: 'part' | 'layer'; point: number[]; box_2d: number[] }[]
}
const numbers = (count: number) => list({ type: 'integer' }, { minItems: count, maxItems: count })
const request = (picture: string, names: string[]): Request => ({
  task: 'shots',
  // 0~1000의 눈금으로 자리를 적는 것은 Gemini만 한다
  only: 'gemini',
  picture,
  system: '의학 삽화에서 부위의 자리를 찾는다. 보이지 않거나 확실하지 않은 부위는 답에서 뺀다.',
  schema: object({
    parts: list(
      object({
        name: { type: 'string', enum: names },
        kind: { type: 'string', enum: ['part', 'layer'] },
        point: numbers(2),
        box_2d: numbers(4)
      })
    )
  }),
  input: `다음 부위를 찾아 이름표가 가리킬 자리를 하나씩 적는다: ${names.join(', ')}
kind는 표피와 진피처럼 가로로 길게 쌓인 층이면 layer, 나머지는 part다.
point는 그 부위 안쪽의 한 점 [y, x]다. 휘거나 속이 빈 부위는 한가운데의 빈 곳이 아니라 살이나 뼈 위를 가리킨다.
box_2d는 그 부위를 꼭 맞게 감싸는 상자 [ymin, xmin, ymax, xmax]다.
모두 0~${SCALE}으로 적는다. 같은 부위가 여러 번 보이면 다른 점들과 떨어져 구별하기 쉬운 것을 고른다.`
})
const inRange = (numbers: number[], count: number) =>
  numbers.length === count && numbers.every(n => n >= 0 && n <= SCALE)
/** 찾지 못한 것은 뺀다 */
export async function findParts(picture: string, names: string[], signal: AbortSignal): Promise<Part[]> {
  if (!names.length) return []
  const { parts } = await generate<Found>(request(picture, names), signal)
  return names.flatMap((name): Part[] => {
    const found = parts.find(p => p.name === name)
    if (!found || !inRange(found.point, 2)) return []
    const [y, x] = found.point.map(n => n / SCALE)
    const [top, , bottom] = found.box_2d.map(n => n / SCALE)
    const layered = found.kind === 'layer' && inRange(found.box_2d, 4) && bottom > top
    return [{ name, point: { x, y }, ...(layered && { span: [top, bottom] }) }]
  })
}
