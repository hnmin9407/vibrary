import { RANGE } from '../../config'
import type { LineEl } from '../../model/types'
import { bindEls, resetEls, update } from '../../actions'
import { ColorField } from '../color/ColorField'
import { Toggle } from '../fields'
import { Section } from '../Section'
import { Slider } from '../inputs'

export function LinePanel({ els }: { els: LineEl[] }) {
  const [first] = els
  const { slider, choice } = bindEls(els)
  return (
    <Section title="모양">
      <ColorField
        label="색"
        value={first.stroke}
        set={stroke => stroke && update(els, { stroke }, 'stroke')}
        reset={resetEls(els, 'stroke')}
      />
      <Slider label="굵기" {...RANGE.stroke} {...slider('sw')} />
      <Toggle label="점선" {...choice('dash')} />
    </Section>
  )
}
