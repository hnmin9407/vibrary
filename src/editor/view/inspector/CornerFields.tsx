/** 모서리를 둥글게 하는 정도와 방향 */
import { Square } from 'lucide-react'
import type { ImageEl, ShapeEl } from '../../model/types'
import { bindEls } from '../../actions'
import { Idle } from '../fields'
import { Slider } from '../inputs'
import { SideField } from '../SideField'

interface CornerFieldsProps {
  els: (ImageEl | ShapeEl)[]
  range: { min: number; max: number; presets: number[] }
}
export function CornerFields({ els, range }: CornerFieldsProps) {
  const { slider, choice } = bindEls(els)
  return (
    <>
      <Slider label="모서리" {...range} {...slider('radius')} />
      <Idle when={els.every(e => !e.radius)}>
        <SideField label="둥근 쪽" none={{ name: '전체', Icon: Square }} {...choice('corners')} />
      </Idle>
    </>
  )
}
