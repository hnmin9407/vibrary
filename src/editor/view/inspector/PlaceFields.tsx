import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Group,
  Ungroup,
  type LucideIcon
} from 'lucide-react'
import { RANGE } from '../../config'
import { union } from '../../model/geometry'
import { elOf, unitBounds, type Unit } from '../../model/groups'
import type { AlignTo } from '../../model/ops'
import { homeOf } from '../../model/layout'
import type { Rect } from '../../model/types'
import { initial, measure, useSlide } from '../../store'
import { align, bundle, distribute, moveTo, resizeTo, sendHome, unbundle } from '../../actions'
import { IconButton } from '../fields'
import { NumberField } from '../inputs'
import { useReset } from '../resets'

const ALIGNS: [AlignTo, string, LucideIcon][] = [
  ['left', '왼쪽 맞춤', AlignStartVertical],
  ['cx', '가로 가운데', AlignCenterVertical],
  ['right', '오른쪽 맞춤', AlignEndVertical],
  ['top', '위 맞춤', AlignStartHorizontal],
  ['cy', '세로 가운데', AlignCenterHorizontal],
  ['bottom', '아래 맞춤', AlignEndHorizontal]
]

/** 잠기지 않은 것의 맞춤, 위치, 크기, 묶기 */
export function PlaceFields({ sel }: { sel: Unit[] }) {
  const s = useSlide()
  const box = union(sel.map(u => unitBounds(s, u, measure)))
  const home = homeOf(s, sel, initial(), measure)
  const el = sel.length === 1 ? elOf(s, sel[0]) : undefined
  const isBundle = sel.length === 1 && s.groups[sel[0]]?.kind === 'bundle'
  const sized = el?.type !== 'text' && el?.type !== 'line'
  const keys: (keyof Rect)[] = sized ? ['x', 'y', 'w', 'h'] : ['x', 'y']
  const moved = keys.some(key => Math.round(box[key]) !== Math.round(home[key]))
  useReset(moved ? () => sendHome(sel, home, sized) : null)
  return (
    <>
      <div className="seg">
        {ALIGNS.map(([to, label, Icon]) => (
          <IconButton key={to} label={label} onClick={() => align(to)}>
            <Icon size={17} />
          </IconButton>
        ))}
      </div>
      <div className="grid2">
        <NumberField label="X" value={Math.round(box.x)} set={x => moveTo(sel, box, { x, y: box.y })} reset={null} />
        <NumberField label="Y" value={Math.round(box.y)} set={y => moveTo(sel, box, { x: box.x, y })} reset={null} />
        {sized && (
          <>
            <NumberField
              label="너비"
              {...RANGE.size}
              value={Math.round(box.w)}
              set={w => resizeTo(sel, box, { w })}
              reset={null}
            />
            <NumberField
              label="높이"
              {...RANGE.size}
              value={Math.round(box.h)}
              set={h => resizeTo(sel, box, { h })}
              reset={null}
            />
          </>
        )}
      </div>
      {sel.length > 2 && (
        <div className="grid2">
          <button className="btn" onClick={() => distribute('x')}>
            <AlignHorizontalSpaceAround size={16} />
            가로 간격 같게
          </button>
          <button className="btn" onClick={() => distribute('y')}>
            <AlignVerticalSpaceAround size={16} />
            세로 간격 같게
          </button>
        </div>
      )}
      {sel.length > 1 && (
        <button className="btn" onClick={bundle}>
          <Group size={16} />
          묶기
        </button>
      )}
      {isBundle && (
        <button className="btn" onClick={unbundle}>
          <Ungroup size={16} />
          묶음 풀기
        </button>
      )}
    </>
  )
}
