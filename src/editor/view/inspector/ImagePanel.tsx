import { useState } from 'react'
import { X } from 'lucide-react'
import { useRunning } from '../../../imaging/running'
import { RedrawFields } from '../../../imaging/view/RedrawFields'
import { RANGE } from '../../config'
import type { ImageEl } from '../../model/types'
import { bindEls, pickFile, resetEls, update } from '../../actions'
import { ColorField } from '../color/ColorField'
import { Choice, Idle, Toggle, type Option } from '../fields'
import { Section, SubSection } from '../Section'
import { Slider } from '../inputs'
import { BlendField } from '../BlendField'
import { CornerFields } from './CornerFields'
import { PhotoField } from '../PhotoField'
import { PositionFields } from '../PositionFields'
import { SideField } from '../SideField'

const FITS: Option<ImageEl['fit']>[] = [
  { value: 'cover', name: '채우기' },
  { value: 'contain', name: '전체 보기' }
]

type Whole<T> = T | 'none'
const SHADES: Option<Whole<'top' | 'bottom'>>[] = [
  { value: 'none', name: '전체' },
  { value: 'top', name: '위' },
  { value: 'bottom', name: '아래' }
]
const picked = <T extends string>(value: Whole<T>) => (value === 'none' ? undefined : (value as T))

function OnePhoto({ el }: { el: ImageEl }) {
  const running = useRunning(el.id)
  const [opened, setOpened] = useState(false)
  const open = opened || !!running
  return (
    <>
      <PhotoField
        src={el.src}
        fit={el.fit}
        pick={() => pickFile({ replace: el.id })}
        make={{ open, toggle: () => setOpened(!open) }}
      />
      {open && <RedrawFields el={el} />}
    </>
  )
}

export function ImagePanel({ els }: { els: ImageEl[] }) {
  const [first] = els
  const { choice, slider } = bindEls(els)
  const filled = els.some(e => e.src)
  return (
    <Section title="사진">
      {els.length === 1 && <OnePhoto key={first.id} el={first} />}
      <CornerFields els={els} range={RANGE.photoRadius} />
      <SubSection title="맞춤">
        <Idle when={!filled}>
          <Choice label="맞춤" options={FITS} {...choice('fit')} />
        </Idle>
        {filled && (
          <>
            <Slider label="사진 크기" {...RANGE.photoZoom} {...slider('zoom')} />
            <PositionFields photos={els} x={slider('px')} y={slider('py')} />
          </>
        )}
      </SubSection>
      <SubSection title="효과">
        {filled && <BlendField {...choice('blend')} />}
        <Slider label="어둡게" {...RANGE.dark} {...slider('dark')} />
        {els.some(e => e.dark > 0) && (
          <>
            <Choice
              label="어두운 쪽"
              named
              value={choice('shade').value ?? 'none'}
              options={SHADES}
              set={v => update(els, { shade: picked(v) })}
              reset={resetEls(els, 'shade')}
            />
            <Idle when={els.every(e => !e.shade)}>
              <Slider label="번짐" {...RANGE.reach} {...slider('reach')} />
            </Idle>
            <ColorField
              label="덮는 색"
              none="검정"
              value={choice('tone').value ?? null}
              set={tone => update(els, { tone: tone ?? undefined }, 'tone')}
              reset={resetEls(els, 'tone')}
            />
          </>
        )}
        <Idle when={!filled}>
          <Slider label="흐리게" {...RANGE.blur} {...slider('blur')} />
        </Idle>
        <SideField label="스며들기" none={{ name: '없음', Icon: X }} {...choice('fade')} />
        <Idle when={!filled}>
          <Toggle label="흑백" {...choice('gray')} />
        </Idle>
      </SubSection>
    </Section>
  )
}
