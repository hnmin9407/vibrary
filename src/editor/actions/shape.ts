/** 도형의 채우기와 테두리. 둘 다 없어 보이지 않는 도형이 되지 않게 한다 */
import { DEFAULT_STROKE } from '../config'
import { color } from '../model/theme'
import type { ShapeEl } from '../model/types'
import { update } from './arrange'

export function setFill(els: ShapeEl[], fill: string | null) {
  const [{ sw, stroke }] = els
  update(els, fill || sw ? { fill } : { fill, stroke: stroke ?? color('main'), sw: DEFAULT_STROKE }, 'fill')
}
export function setStroke(els: ShapeEl[], stroke: string | null) {
  const [{ sw, fill }] = els
  update(els, stroke ? { stroke, sw: sw || DEFAULT_STROKE } : { stroke, sw: 0, fill: fill ?? color('tint') }, 'stroke')
}
