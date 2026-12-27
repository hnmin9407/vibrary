/** 글자를 뺀 요소들의 모양 */
import { DEFAULT_ZOOM, FADE_SOLID } from '../../config'
import type { El, IconEl, ImageEl, LineEl, ShapeEl, Side, TextEl } from '../../model/types'
import { color, type LogoTone } from '../../model/theme'
import { shadeStops } from '../../model/shade'
import { ICONS } from '../icons'

/** 둥근 쪽의 두 모서리. 왼쪽 위부터 시계 방향 */
const ROUND_AT: Record<Side, number[]> = {
  top: [1, 1, 0, 0],
  right: [0, 1, 1, 0],
  bottom: [0, 0, 1, 1],
  left: [1, 0, 0, 1]
}
const rounded = (radius: number, side?: Side) =>
  side ? ROUND_AT[side].map(on => `${on * radius}px`).join(' ') : radius

const Shape = ({ el }: { el: ShapeEl }) => (
  <div
    className="fill"
    style={{
      background: el.fill ?? 'transparent',
      border: el.stroke && el.sw ? `${el.sw}px ${el.dash ? 'dashed' : 'solid'} ${el.stroke}` : undefined,
      borderRadius: el.kind === 'ellipse' ? '50%' : rounded(el.radius, el.corners)
    }}
  />
)

function Line({ el }: { el: LineEl }) {
  const pad = el.sw
  const x = Math.min(0, el.w) - pad
  const y = Math.min(0, el.h) - pad
  return (
    <svg
      className="line"
      style={{ left: x, top: y }}
      width={Math.abs(el.w) + pad * 2}
      height={Math.abs(el.h) + pad * 2}
    >
      <line
        x1={-x}
        y1={-y}
        x2={el.w - x}
        y2={el.h - y}
        stroke={el.stroke}
        strokeWidth={el.sw}
        strokeDasharray={el.dash ? `${el.sw * 3} ${el.sw * 2.5}` : undefined}
      />
    </svg>
  )
}

/** 아래쪽을 덮어 글을 놓는 사진이면 위쪽에 표시한다 */
const EmptyPhoto = ({ shade }: Pick<ImageEl, 'shade'>) => (
  <svg
    className="empty-photo"
    style={{ top: shade === 'bottom' ? '28%' : '50%' }}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color('photoIcon')}
    strokeWidth="1.2"
  >
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m4 18 5-4 3 2 4-4 5 5" />
  </svg>
)
/** 스며드는 쪽에서 반대쪽으로 갈수록 또렷해진다 */
const CLEAR_TOWARD: Record<Side, string> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }
/** bleed: 보이는 영역 밖으로 더 그린 크기 */
export const fadeMask = (side: Side, bleed = 0) =>
  `linear-gradient(to ${CLEAR_TOWARD[side]}, transparent ${bleed}px, #000 calc(${bleed}px + (100% - ${bleed * 2}px) * ${FADE_SOLID / 100}))`
const photoClip = (el: ImageEl) => ({
  borderRadius: rounded(el.radius, el.corners),
  maskImage: el.fade && fadeMask(el.fade)
})
/** auto는 그리기 전에 다른 값으로 바뀐다 */
export const LOGO_FILTER: Record<LogoTone, string> = {
  auto: '',
  original: '',
  white: 'brightness(0) invert(1)',
  dark: 'brightness(0) invert(0.07)'
}
const shadeOf = ({ shade, reach, tone = '#000' }: ImageEl) => {
  if (!shade) return tone
  const { clear, solid } = shadeStops(shade, reach)
  const stops = [`transparent ${clear}%`, `${tone} ${solid}%`]
  return `linear-gradient(${(clear < solid ? stops : stops.toReversed()).join()})`
}
interface PictureProps extends Pick<ImageEl, 'fit' | 'px' | 'py' | 'zoom' | 'blur'> {
  src: string
  /** 흐리게 하면 가장자리가 비치므로 칸 밖으로 더 그리는 크기 */
  bleed: number
  /** 흐리게 말고 더 줄 효과 */
  filter?: string
}
/** 칸 안에 놓인 사진 */
export function Picture({ src, fit, px, py, zoom = DEFAULT_ZOOM, blur, bleed, filter = '' }: PictureProps) {
  const scale = zoom / 100
  const side = `calc(100% + ${bleed * 2}px)`
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      style={{
        inset: -bleed,
        width: side,
        height: side,
        objectFit: fit,
        objectPosition: `${px}% ${py}%`,
        transformOrigin: `${px}% ${py}%`,
        transform: `scale(${scale})`,
        filter: `${blur ? `blur(${blur / scale}px)` : ''} ${filter}`.trim() || undefined
      }}
    />
  )
}
function Photo({ el }: { el: ImageEl }) {
  const filter = [el.gray && 'grayscale(1)', el.logoTone && LOGO_FILTER[el.logoTone]].filter(Boolean).join(' ')
  return (
    <div className="photo" style={{ ...photoClip(el), background: el.src || el.logo ? undefined : color('photo') }}>
      {el.src ? <Picture {...el} src={el.src} bleed={el.blur} filter={filter} /> : <EmptyPhoto shade={el.shade} />}
      {el.dark > 0 && <div className="shade" style={{ opacity: el.dark / 100, background: shadeOf(el) }} />}
    </div>
  )
}
/** 사진 위로 번지는 색. 사진과 함께 섞이지 않도록 따로 그린다 */
export const PhotoVeil = ({ el }: { el: ImageEl }) => (
  <div className="photo" style={photoClip(el)}>
    <div className="veil" style={{ backgroundPositionY: -el.y }} />
  </div>
)

function Icon({ el }: { el: IconEl }) {
  const Glyph = ICONS[el.icon] ?? ICONS.Check
  const style = el.turn ? { transform: `rotate(${el.turn}deg)` } : undefined
  return <Glyph width="100%" height="100%" color={el.color} strokeWidth={el.sw} display="block" style={style} />
}

export function ElementBody({ el }: { el: Exclude<El, TextEl> }) {
  switch (el.type) {
    case 'shape':
      return <Shape el={el} />
    case 'line':
      return <Line el={el} />
    case 'image':
      return <Photo el={el} />
    case 'icon':
      return <Icon el={el} />
  }
}
