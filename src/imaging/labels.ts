/** 메디컬 삽화를 여백에 맞춰 담고, 이름표를 편집할 수 있는 글과 선으로 놓는다 */
import { DEFAULT_FONT } from '../editor/config'
import { line, text } from '../editor/model/create'
import type { Size } from '../editor/model/geometry'
import type { El } from '../editor/model/types'
import { escape } from '../editor/richtext'
import { decode, figureIn } from './ink'
import { arrange, type Label } from './placing'
import type { Drawn, Part } from './types'

/** 그림의 배경이 늘 희므로 색은 디자인을 따르지 않는다 */
const LOOK = { fs: 24, fw: 500, lh: 1.3, color: '#262b3a' }
const LINE = { sw: 1.5, stroke: '#56607c' }
const JPEG_QUALITY = 0.95

const sizeOf = (() => {
  const pen = document.createElement('canvas').getContext('2d')!
  return (name: string): Size => {
    pen.font = `${LOOK.fw} ${LOOK.fs}px "${DEFAULT_FONT}"`
    return { w: Math.ceil(pen.measureText(name).width), h: LOOK.fs * LOOK.lh }
  }
})()

/** 배경만 있는 부분을 잘라 내고 이름표와 로고가 놓일 만큼만 비운다. foot: 로고가 놓일 높이 */
export async function compose(src: string, parts: Part[], foot: number): Promise<Required<Drawn>> {
  const image = await decode(src)
  const { background, figure: cut } = figureIn(image)
  // 자리는 원래 그림에서 찾았으므로 잘라 낸 그림에 맞춘다
  const within = (at: number, from: number, length: number) => Math.min(1, Math.max(0, (at - from) / length))
  const [w, h] = [image.naturalWidth, image.naturalHeight]
  const across = (x: number) => within(x * w, cut.x, cut.w)
  const down = (y: number) => within(y * h, cut.y, cut.h)
  const moved = parts.map(({ name, point, span }) => ({
    name,
    point: { x: across(point.x), y: down(point.y) },
    span: span && ([down(span[0]), down(span[1])] satisfies Part['span']),
    size: sizeOf(name)
  }))
  const { page, figure, labels } = arrange(moved, cut, foot)
  // 그림의 선명함을 지키는 크기로 그린다
  const k = cut.w / figure.w
  const size = { w: Math.round(page.w * k), h: Math.round(page.h * k) }
  const canvas = Object.assign(document.createElement('canvas'), { width: size.w, height: size.h })
  const pen = canvas.getContext('2d')!
  pen.fillStyle = background
  pen.fillRect(0, 0, size.w, size.h)
  pen.drawImage(image, cut.x, cut.y, cut.w, cut.h, figure.x * k, figure.y * k, cut.w, cut.h)
  return { src: canvas.toDataURL('image/jpeg', JPEG_QUALITY), size: page, labels }
}

export const labelEls = (labels: Label[]): El[] =>
  labels.flatMap(({ name, x, y, align, lines }): El[] => [
    ...lines.map(([from, to]) => line(from.x, from.y, to.x - from.x, to.y - from.y, LINE)),
    text(escape(name), x, y - (LOOK.fs * LOOK.lh) / 2, { ...LOOK, ff: DEFAULT_FONT, align })
  ])
