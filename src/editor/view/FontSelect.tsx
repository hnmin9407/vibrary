import type { Reset } from '../actions'
import { cssFont } from '../model/theme'
import { FONT_GROUPS } from '../fonts'
import { SelectField } from './SelectField'

const GROUPS = FONT_GROUPS.map(({ name, fonts }) => ({
  name,
  options: fonts.map(f => ({ value: f.family, name: f.name, fontFamily: cssFont(f.family) }))
}))

interface FontSelectProps {
  label: string
  /** 'mixed': 고른 글자들의 글꼴이 서로 다름 */
  value: string
  /** 칸의 글을 그릴 글꼴. 없으면 고른 값 */
  shown?: string
  /** 글꼴 이름 대신 고를 수 있는 공통 값 */
  shared: { value: string; name: string; fontFamily?: string }[]
  set: (family: string) => void
  reset: Reset
  /** 글꼴 파일을 불러온다 */
  ready: (family: string) => Promise<unknown> | undefined
}
export const FontSelect = ({ label, value, shown = value, shared, set, reset, ready }: FontSelectProps) => (
  <SelectField
    label={label}
    value={value}
    mixed="여러 글꼴"
    fontFamily={cssFont(shown)}
    groups={[{ options: shared }, ...GROUPS]}
    set={set}
    reset={reset}
    ready={ready}
    live
  />
)
