/** 편집하는 슬라이드에서 그림을 그리고 있는 사진 칸을 덮는다 */
import { Thinking } from '../../editor/view/Thinking'
import type { Slide } from '../../editor/model/types'
import { useRedraws } from '../redraw'

export function Drawings({ slide, scale }: { slide: Slide; scale: number }) {
  const running = useRedraws()
  return slide.els
    .filter(({ id }) => running.has(id))
    .map(({ id, x, y, w, h }) => (
      <div
        key={id}
        className="drawing"
        style={{ left: x * scale, top: y * scale, width: w * scale, height: h * scale }}
      >
        <Thinking />
      </div>
    ))
}
