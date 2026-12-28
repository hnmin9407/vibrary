import { ArrowDown, ArrowUp, Plus, Trash2, Ungroup } from 'lucide-react'
import { LIST_COLUMNS, RANGE } from '../../config'
import { layoutOf, LIST_SLOT } from '../../model/layout'
import type { Unit } from '../../model/groups'
import { initial, useSlide } from '../../store'
import { addItem, moveItem, removeItem, resetTo, setList, unbundleList } from '../../actions'
import { Choice, IconButton } from '../fields'
import { Section } from '../Section'
import { Slider } from '../inputs'

export function ListPanel({ id, item, locked }: { id: Unit; item?: Unit; locked: boolean }) {
  const s = useSlide()
  const list = s.groups[id].list!
  const start = initial().lists.get(id)!
  const fixed = s.groups[id].slot === LIST_SLOT
  // 항목은 내용이라 잠겨 있어도 바꾸고, 한 줄 개수와 간격은 배치라 잠금을 따른다
  const adjustable = !locked && (!fixed || layoutOf(s.layout.id).items?.grid)
  const full = fixed && list.items.length >= layoutOf(s.layout.id).items!.max
  const index = item ? list.items.indexOf(item) : -1
  return (
    <Section title={`항목 ${list.items.length}개`} name="항목">
      <div className={item ? 'grid2' : undefined}>
        <button className="btn" disabled={full} onClick={() => addItem(id)}>
          <Plus size={16} />
          항목 추가
        </button>
        {item && index >= 0 && (
          <div className="seg">
            <IconButton label="항목 순서 앞으로" disabled={index === 0} onClick={() => moveItem(item, -1)}>
              <ArrowUp size={16} />
            </IconButton>
            <IconButton
              label="항목 순서 뒤로"
              disabled={index === list.items.length - 1}
              onClick={() => moveItem(item, 1)}
            >
              <ArrowDown size={16} />
            </IconButton>
            <IconButton label="항목 지우기" onClick={() => removeItem(item)}>
              <Trash2 size={16} />
            </IconButton>
          </div>
        )}
      </div>
      {adjustable && (
        <>
          <Choice
            label="한 줄에"
            named
            value={list.cols}
            options={LIST_COLUMNS.map(n => ({ value: n, name: String(n) }))}
            set={cols => setList(id, { cols })}
            reset={resetTo(list.cols, start.cols, cols => setList(id, { cols }))}
          />
          <Slider
            label="간격"
            {...RANGE.listGap}
            value={Math.round(list.gap)}
            reset={resetTo(Math.round(list.gap), Math.round(start.gap), () => setList(id, { gap: start.gap }))}
            set={gap => setList(id, { gap })}
          />
        </>
      )}
      {!fixed && (
        <button className="btn" onClick={() => unbundleList(id)}>
          <Ungroup size={16} />
          목록 풀기
        </button>
      )}
    </Section>
  )
}
