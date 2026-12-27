import { DEFAULT_REACH, RANGE } from '../../config'
import { initial } from '../../store'
import { overlayStartsOver, resetOverlay, resetOverlayPlace, setOverlay, updateOverlay } from '../../actions'
import { ColorField } from '../color/ColorField'
import { Choice, Idle, type Option } from '../fields'
import { Section } from '../Section'
import { Slider } from '../inputs'
import { useDesign } from '../useDesign'

const PLACES: Option<'over' | 'under'>[] = [
  { value: 'over', name: '사진 위' },
  { value: 'under', name: '사진 아래' }
]

/** 슬라이드 아래에서 위로 번지는 색 */
export function OverlayPanel() {
  const { scope, slides } = useDesign()
  const [{ bgTo, bgOver, bgReach = DEFAULT_REACH }] = slides
  const spread = slides.filter(s => s.bgTo)
  const recolored = slides.some(s => s.bgTo !== initial(s).bgTo)
  const replaced = spread.some(s => !!s.bgOver !== overlayStartsOver(s))
  const reached = spread.some(s => (s.bgReach ?? DEFAULT_REACH) !== DEFAULT_REACH)
  const pictured = slides.some(s => s.els.some(e => e.type === 'image' && !e.logo && !e.hidden))
  return (
    <Section title="오버레이">
      <ColorField
        label="오버레이 색"
        none="없음"
        value={slides.every(s => s.bgTo === bgTo) ? (bgTo ?? null) : 'mixed'}
        set={bgTo => setOverlay(bgTo, scope)}
        reset={recolored ? () => resetOverlay(scope) : null}
      />
      {spread.length === slides.length && (
        <>
          <Idle when={!pictured}>
            <Choice
              label="위치"
              named
              value={bgOver ? 'over' : 'under'}
              options={PLACES}
              set={place => updateOverlay({ bgOver: place === 'over' }, scope)}
              reset={replaced ? () => resetOverlayPlace(scope) : null}
            />
          </Idle>
          <Slider
            label="번짐"
            {...RANGE.reach}
            value={bgReach}
            reset={reached ? () => updateOverlay({ bgReach: DEFAULT_REACH }, scope) : null}
            set={bgReach => updateOverlay({ bgReach }, scope, 'bgReach')}
          />
        </>
      )}
    </Section>
  )
}
