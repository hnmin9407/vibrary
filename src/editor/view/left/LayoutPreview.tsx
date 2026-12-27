/** 레이아웃을 실제로 적용한 슬라이드를 고르는 화면 옆에 크게 보여 준다 */
import { useMemo } from 'react'
import { clamp } from '../../model/geometry'
import type { Slide } from '../../model/types'
import { useEditor } from '../../store'
import { SlideView } from '../slide/SlideView'

const WIDTH = 280
const GAP = 12

type MakeSlide = (id: string) => Slide

export interface PreviewAt {
  id: string
  /** 바로 앞에 보이던 레이아웃. 새 모습이 그 위로 겹쳐 나타난다 */
  before?: string
  /** 고르는 화면의 오른쪽 끝 */
  x: number
  /** 가리킨 단추의 위쪽 */
  y: number
  /** false면 사라지는 중 */
  on: boolean
}
interface LayoutPreviewProps {
  at: PreviewAt
  preview: MakeSlide
  /** 다 사라졌을 때 */
  onGone: () => void
}
export function LayoutPreview({ at: { id, before, x, y, on }, preview, onGone }: LayoutPreviewProps) {
  const { w, h } = useEditor(s => s.doc)
  const height = (WIDTH * h) / w
  const top = clamp(y, GAP, window.innerHeight - height - GAP)
  return (
    <div
      className="layout-preview"
      aria-hidden="true"
      data-on={on}
      style={{ left: x + GAP, top, width: WIDTH, height }}
      onTransitionEnd={e => {
        if (!on && e.propertyName === 'opacity') onGone()
      }}
    >
      {before && <Picture key={before} id={before} preview={preview} />}
      <Picture key={id} id={id} preview={preview} />
    </div>
  )
}

function Picture({ id, preview }: { id: string; preview: MakeSlide }) {
  const { w, h, theme } = useEditor(s => s.doc)
  const slide = useMemo(() => preview(id), [preview, id])
  return (
    <div>
      <SlideView slide={slide} theme={theme} w={w} h={h} scale={WIDTH / w} />
    </div>
  )
}
