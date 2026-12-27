/** 슬라이드를 그린다. 편집 화면과 작은 미리보기가 같은 코드를 쓴다. */
import { memo, type CSSProperties } from 'react'
import { DEFAULT_REACH, GROUND_BLEED } from '../../config'
import type { BackdropPhoto, El, Slide, TextEl } from '../../model/types'
import { wholeBackdrop } from '../../model/create'
import { themeVars, type Theme } from '../../model/theme'
import { themeOf } from '../../model/theme/look'
import { textStyle, withMarks } from '../../richtext'
import { useAutoLogo } from './backlight'
import { LiveText, type Caret } from './LiveText'
import { ElementBody, fadeMask, PhotoVeil, Picture } from './shapes'

interface ElementProps {
  el: El
  /** 편집 화면이면 true, 미리보기면 false */
  live: boolean
  editing: boolean
  caret: Caret | null
}
const Element = memo(function Element({ el, live, editing, caret }: ElementProps) {
  if (el.hidden) return null
  const sized = el.type !== 'line' && el.type !== 'text'
  const box = { left: el.x, top: el.y, width: sized ? el.w : 0, height: sized ? el.h : 0, opacity: el.opacity }
  const photo = el.type === 'image' && !el.logo ? el : null
  return (
    <>
      <div
        className="el"
        data-el={live ? el.id : undefined}
        style={{ ...box, mixBlendMode: photo?.src ? photo.blend : undefined }}
      >
        {el.type !== 'text' ? (
          <ElementBody el={el} />
        ) : live ? (
          <LiveText el={el} editing={editing} caret={caret} />
        ) : (
          <StaticText el={el} />
        )}
      </div>
      {photo && (
        <div className="el" style={box}>
          <PhotoVeil el={photo} />
        </div>
      )}
    </>
  )
})
const StaticText = ({ el }: { el: TextEl }) => (
  <div style={textStyle(el)}>
    <span dangerouslySetInnerHTML={{ __html: withMarks(el.html) }} />
  </div>
)

/** 번지는 색. 사진 위로 덮을 때는 사진(.veil)에도 같은 높이로 칠해 하나로 이어진다 */
const overlayOf = ({ bgTo, bgReach = DEFAULT_REACH }: Slide) =>
  bgTo ? `linear-gradient(transparent ${100 - bgReach}%, ${bgTo})` : 'none'

/** 화면 픽셀에 딱 맞지 않아도 가장자리가 비치지 않게 바탕을 슬라이드 밖까지 깐다 */
const bleedBy = (bleed: number) => ({
  inset: -bleed,
  width: `calc(100% + ${bleed * 2}px)`,
  height: `calc(100% + ${bleed * 2}px)`
})
function Backdrop({ photo }: { photo: BackdropPhoto }) {
  const { opacity, blend, fade, ...picture } = wholeBackdrop(photo)
  return (
    <div
      className="backdrop"
      style={{
        ...bleedBy(GROUND_BLEED),
        opacity: opacity / 100,
        mixBlendMode: blend,
        maskImage: fade && fadeMask(fade, GROUND_BLEED)
      }}
    >
      <Picture {...picture} fit="cover" bleed={picture.blur * 2} />
    </div>
  )
}

interface SlideViewProps {
  slide: Slide
  /** 글 전체의 디자인 */
  theme: Theme
  w: number
  h: number
  scale: number
  live?: boolean
  editing?: string | null
  caret?: Caret | null
}
export const SlideView = memo(function SlideView({
  slide: saved,
  theme: shared,
  w,
  h,
  scale,
  live = false,
  editing = null,
  caret = null
}: SlideViewProps) {
  const theme = themeOf(shared, saved)
  const slide = useAutoLogo(saved, theme, w, h)
  const overlay = overlayOf(slide)
  return (
    <div className="slide-frame" style={{ width: w * scale, height: h * scale }}>
      <div
        className="slide"
        data-slide={live ? slide.id : undefined}
        data-w={w}
        style={
          {
            ...themeVars(theme),
            '--veil': slide.bgOver ? overlay : 'none',
            '--slide-h': `${h}px`,
            width: w,
            height: h,
            transform: `scale(${scale})`
          } as CSSProperties
        }
      >
        <div className="ground" style={{ ...bleedBy(GROUND_BLEED), background: slide.bg }} />
        {slide.bgPhoto && <Backdrop photo={slide.bgPhoto} />}
        <div className="spread" style={{ background: overlay }} />
        {slide.els.map(el => (
          <Element
            key={el.id}
            el={el}
            live={live}
            editing={editing === el.id}
            caret={editing === el.id ? caret : null}
          />
        ))}
      </div>
    </div>
  )
})
