/** 편집하는 슬라이드에서 그림을 그리고 있는 사진 칸이나, 다시 만드는 슬라이드를 덮는다 */
import { Thinking } from '../../editor/view/Thinking'
import type { Slide } from '../../editor/model/types'
import { useAllRunning } from '../running'

export function Drawings({ slide, scale }: { slide: Slide; scale: number }) {
  const running = useAllRunning()
  if (running.has(slide.id))
    return (
      <div className="drawing" style={{ inset: 0 }}>
        <Thinking />
      </div>
    )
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
