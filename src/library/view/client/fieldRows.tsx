/** 값 하나를 바꾸는 줄 */
import type { ReactNode } from 'react'
import { Toggle } from '../../../editor/view/fields'
import { TextBox } from '../../../editor/view/TextBox'
import { Row, type RowHead } from './Row'
import { TagField } from './TagField'

interface FieldRowProps<T> extends RowHead {
  value: T
  set: (value: T) => void
}
export const TextRow = ({ value, set, ...head }: FieldRowProps<string>) => (
  <Row {...head}>
    <TextBox label={head.label} value={value} set={set} />
  </Row>
)
export const TagRow = ({ value, set, ...head }: FieldRowProps<string>) => (
  <Row {...head}>
    <TagField label={head.label} value={value} set={set} />
  </Row>
)
interface ToggleRowProps extends FieldRowProps<boolean> {
  /** 차례를 바꾸는 손잡이 */
  grip?: ReactNode
  /** 켰을 때 아래에 보이는 칸 */
  children?: ReactNode
}
export const ToggleRow = ({ value, set, grip, children, ...head }: ToggleRowProps) => (
  <Row
    {...head}
    aside={
      <div className="row-actions">
        {grip}
        <Toggle label={head.label} named={false} value={value} set={set} reset={null} />
      </div>
    }
  >
    {value && children}
  </Row>
)
