import { RANGE } from '../../config'
import type { ShapeEl } from '../../model/types'
import { bindEls, resetEls, setFill, setStroke } from '../../actions'
import { ColorField } from '../color/ColorField'
import { Toggle } from '../fields'
import { Section } from '../Section'
import { Slider } from '../inputs'
import { CornerFields } from './CornerFields'

export function ShapePanel({ els }: { els: ShapeEl[] }) {
  const [first] = els
  const { slider, choice } = bindEls(els)
  return (
    <Section title="모양">
      <ColorField
        label="채우기"
        none="채우지 않기"
        value={first.fill}
        set={fill => setFill(els, fill)}
        reset={resetEls(els, 'fill')}
      />
      <ColorField
        label="테두리"
        none="테두리 없음"
        value={first.sw ? first.stroke : null}
        set={stroke => setStroke(els, stroke)}
        reset={resetEls(els, 'stroke', ['sw'])}
      />
      {first.sw > 0 && <Slider label="테두리 굵기" {...RANGE.stroke} {...slider('sw')} />}
      {first.sw > 0 && <Toggle label="점선" {...choice('dash')} />}
      {first.kind === 'rect' && <CornerFields els={els} range={RANGE.shapeRadius} />}
    </Section>
  )
}
