/** 칸 안에서 사진이 보이는 자리. 움직일 여유가 없는 방향은 쓸 수 없다 */
import type { Reset } from '../actions'
import { RANGE } from '../config'
import { Idle } from './fields'
import { Slider } from './inputs'
import { useFixedAxes } from './pictures'

interface Axis {
  value: number | null
  set: (n: number) => void
  reset: Reset
}
interface PositionFieldsProps {
  photos: Parameters<typeof useFixedAxes>[0]
  x: Axis
  y: Axis
}
export function PositionFields({ photos, x, y }: PositionFieldsProps) {
  const fixed = useFixedAxes(photos)
  return (
    <>
      <Idle when={fixed.x}>
        <Slider label="가로 위치" {...RANGE.position} {...x} />
      </Idle>
      <Idle when={fixed.y}>
        <Slider label="세로 위치" {...RANGE.position} {...y} />
      </Idle>
    </>
  )
}
