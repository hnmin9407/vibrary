import { MIN_ITEMS } from '../../config'
import type { Field } from '../../model/content'
import type { Slide } from '../../model/types'
import { arranged, contentOf, layoutList } from '../../model/layout'
import { MOODS } from '../../model/theme/moods'
import { useTheme } from '../../store'
import { layoutReset, openPane, resetTo, setField, setItemCount } from '../../actions'
import { Toggle } from '../fields'
import { ResetValue } from '../resets'
import { Section } from '../Section'
import { Stepper } from '../inputs'
import { LayoutGlyph } from '../LayoutGlyph'

const FIELD_NAMES: Partial<Record<Field, string>> = {
  lead: '소제목',
  title: '제목',
  sub: '설명',
  foot: '맺음말',
  tag: '분류',
  by: '이름',
  headA: '첫째 칸 이름',
  headB: '둘째 칸 이름',
  headC: '셋째 칸 이름'
}

export function LayoutPanel({ slide }: { slide: Slide }) {
  const { mood } = useTheme()
  const { name, fields, items, sample } = arranged(slide.layout.id, MOODS[mood])
  const count = layoutList(slide)?.list!.items.length
  const content = contentOf(slide)
  const texts = fields.filter(f => f in FIELD_NAMES)
  return (
    <Section title="레이아웃">
      <div className="current">
        <i>
          <LayoutGlyph id={slide.layout.id} />
        </i>
        <div>
          <b>{name}</b>
          <button className="btn" onClick={() => openPane('layout')}>
            레이아웃 바꾸기
          </button>
        </div>
      </div>
      {count && items && items.max > MIN_ITEMS && (
        <Stepper
          label="항목"
          value={count}
          min={MIN_ITEMS}
          max={items.max}
          reset={resetTo(count, sample.items!.length, setItemCount)}
          set={setItemCount}
        />
      )}
      {texts.length > 0 && (
        <div className="grid2">
          {texts.map(f => (
            <Toggle
              key={f}
              label={FIELD_NAMES[f]!}
              value={!!content[f]}
              set={on => setField(f, on)}
              reset={resetTo(!!content[f], !!sample[f], on => setField(f, on))}
            />
          ))}
        </div>
      )}
      <ResetValue reset={layoutReset(slide)} />
    </Section>
  )
}
