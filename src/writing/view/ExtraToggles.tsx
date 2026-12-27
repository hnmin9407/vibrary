/** 글에 넣거나 뺄 것 */
import { Toggle } from '../../editor/view/fields'
import type { Extras } from '../types'

const NAMES: { name: keyof Extras; label: string }[] = [
  { name: 'strength', label: '병원 강점' },
  { name: 'illustration', label: '메디컬 삽화' },
  { name: 'doctor', label: '병원 이미지' },
  { name: 'youtube', label: '유튜브 영상' }
]
interface ExtraTogglesProps {
  value: Extras
  /** 유튜브 채널이 없는 거래처에서는 보이지 않는다 */
  youtube: boolean
  set: (patch: Partial<Extras>) => void
}
export const ExtraToggles = ({ value, youtube, set }: ExtraTogglesProps) =>
  NAMES.filter(({ name }) => youtube || name !== 'youtube').map(({ name, label }) => (
    <Toggle key={name} label={label} value={value[name]} set={on => set({ [name]: on })} reset={null} />
  ))
