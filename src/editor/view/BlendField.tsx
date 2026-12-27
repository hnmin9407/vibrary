import type { Reset } from '../actions'
import type { Blend } from '../model/types'
import { SelectField } from './SelectField'

const BLENDS: { value: Blend; name: string }[] = [
  { value: 'normal', name: '표준' },
  { value: 'multiply', name: '곱하기' },
  { value: 'darken', name: '어둡게' },
  { value: 'screen', name: '스크린' },
  { value: 'lighten', name: '밝게' },
  { value: 'overlay', name: '오버레이' },
  { value: 'soft-light', name: '소프트 라이트' },
  { value: 'hard-light', name: '하드 라이트' },
  { value: 'luminosity', name: '광도' }
]
/** 사진이 그 아래의 색, 사진과 섞이는 방식 */
interface BlendFieldProps {
  value: Blend | 'mixed'
  set: (blend: Blend) => void
  reset: Reset
}
export const BlendField = ({ value, set, reset }: BlendFieldProps) => (
  <SelectField
    label="혼합"
    value={value}
    mixed="여러 방식"
    groups={[{ options: BLENDS }]}
    set={set}
    reset={reset}
    live
  />
)
