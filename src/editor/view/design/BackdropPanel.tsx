import { ImagePlus, X } from 'lucide-react'
import { RANGE } from '../../config'
import type { BackdropPhoto } from '../../model/types'
import { backdropPhoto, wholeBackdrop } from '../../model/create'
import { color, type Ground } from '../../model/theme'
import { initial, useEditor } from '../../store'
import {
  pickFile,
  removeBackdrop,
  resetBackground,
  resetTo,
  setBackground,
  setGround,
  updateBackdrop,
  type Scope
} from '../../actions'
import { ColorField } from '../color/ColorField'
import { Choice, type Option } from '../fields'
import { Section, SubSection } from '../Section'
import { Slider } from '../inputs'
import { BlendField } from '../BlendField'
import { PhotoField } from '../PhotoField'
import { PositionFields } from '../PositionFields'
import { SideField } from '../SideField'
import { useDesign } from '../useDesign'

const GROUNDS: Option<Ground>[] = [
  { value: 'white', name: '흰색' },
  { value: 'pale', name: '연한' },
  { value: 'dark', name: '어두운' },
  { value: 'main', name: '메인' }
]
const fresh = backdropPhoto('')
/** 바탕 이미지의 값 하나를 패널의 칸과 잇는다 */
function bindPhoto(photo: BackdropPhoto, scope: Scope) {
  const now = wholeBackdrop(photo)
  const bind = <K extends keyof typeof now>(name: K, key?: string) => {
    const set = (value: (typeof now)[K]) => updateBackdrop({ [name]: value }, scope, key)
    return { value: now[name], set, reset: resetTo(now[name], fresh[name], set) }
  }
  return {
    choice: <K extends 'blend' | 'fade'>(name: K) => bind(name),
    /** 이어진 조절은 되돌리기 한 단계가 된다 */
    slider: (name: 'zoom' | 'px' | 'py' | 'opacity' | 'blur') => bind(name, name)
  }
}

/** 글자, 카드, 선의 색까지 함께 정하는 바탕 */
function GroundField() {
  const { scope, theme, base } = useDesign()
  const set = (ground: Ground) => setGround(ground, scope)
  return (
    <Choice
      label="바탕"
      value={theme.ground}
      options={GROUNDS}
      set={set}
      reset={resetTo(theme.ground, base.ground, set)}
    />
  )
}

/** 슬라이드의 바탕색과 그 위에 섞이는 바탕 이미지 */
export function BackdropPanel() {
  const { scope, slides } = useDesign()
  const [{ bg, bgPhoto }] = slides
  // 레이아웃마다 바탕색의 이름이 달라도 고치지 않았으면 모두 기본 바탕색이다
  const changed = slides.some(s => s.bg !== initial(s).bg)
  const start = slides.length > 1 ? color('paper') : bg
  const shown = !changed ? start : slides.every(s => s.bg === bg) ? bg : 'mixed'
  const photo = slides.every(s => s.bgPhoto?.src === bgPhoto?.src) ? bgPhoto : undefined
  const pick = () => pickFile({ backdrop: scope })
  return (
    <Section title="바탕">
      <GroundField />
      <ColorField
        label="바탕색"
        value={shown}
        set={bg => bg && setBackground(bg, scope)}
        reset={changed ? () => resetBackground(scope) : null}
      />
      {photo ? (
        <PhotoField
          src={photo.src}
          pick={pick}
          remove={{ label: '바탕 이미지 지우기', run: () => removeBackdrop(scope) }}
        />
      ) : (
        <button className="btn" onClick={pick}>
          <ImagePlus size={16} />
          바탕 이미지 넣기
        </button>
      )}
      {photo && <PhotoSections photo={photo} scope={scope} />}
    </Section>
  )
}

function PhotoSections({ photo, scope }: { photo: BackdropPhoto; scope: Scope }) {
  const { choice, slider } = bindPhoto(photo, scope)
  const { w, h } = useEditor(s => s.doc)
  return (
    <>
      <SubSection title="이미지 맞춤">
        <Slider label="사진 크기" {...RANGE.photoZoom} {...slider('zoom')} />
        <PositionFields photos={[{ ...photo, w, h, fit: 'cover' }]} x={slider('px')} y={slider('py')} />
      </SubSection>
      <SubSection title="이미지 효과">
        <BlendField {...choice('blend')} />
        <Slider label="투명도" {...RANGE.opacity} {...slider('opacity')} />
        <Slider label="흐리게" {...RANGE.blur} {...slider('blur')} />
        <SideField label="스며들기" none={{ name: '없음', Icon: X }} {...choice('fade')} />
      </SubSection>
    </>
  )
}
