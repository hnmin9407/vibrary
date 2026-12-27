import { RANGE } from '../../config'
import type { IconEl } from '../../model/types'
import { ITEM_MARK } from '../../model/layout'
import { initial } from '../../store'
import { bindEls, resetEls, setMark, update } from '../../actions'
import { ColorField } from '../color/ColorField'
import { Choice } from '../fields'
import { ResetValue } from '../resets'
import { Section } from '../Section'
import { Slider } from '../inputs'
import { IconGrid } from '../IconGrid'

const MARKS = [
  { value: 'Circle', name: 'O' },
  { value: 'X', name: 'X' }
]

export function IconPanel({ els }: { els: IconEl[] }) {
  const [first] = els
  const { slider } = bindEls(els)
  const marks = els.every(e => e.slot === ITEM_MARK)
  const resetIcon = resetEls(els, 'icon')
  return (
    <Section title="모양">
      <ColorField
        label="색"
        value={first.color}
        set={color => color && update(els, { color }, 'color')}
        reset={resetEls(els, 'color')}
      />
      <Slider label="선 굵기" {...RANGE.iconStroke} {...slider('sw')} />
      <Slider label="방향" {...RANGE.iconTurn} {...slider('turn')} />
      {marks ? (
        <Choice
          label="표시"
          named
          value={first.icon}
          options={MARKS}
          set={icon => setMark(els, () => icon)}
          reset={resetIcon && (() => setMark(els, el => (initial().els.get(el.id) as IconEl).icon))}
        />
      ) : (
        <>
          <ResetValue reset={resetIcon} />
          <div className="named">
            <span>아이콘</span>
          </div>
          <IconGrid value={first.icon} pick={icon => update(els, { icon })} />
        </>
      )}
    </Section>
  )
}
