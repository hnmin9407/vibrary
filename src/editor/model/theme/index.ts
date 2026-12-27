/**
 * 글 전체의 디자인. 슬라이드의 색과 글꼴은 '메인색', '제목 글꼴'처럼 이름(CSS 변수)으로 저장하므로
 * 여기 값만 바꾸면 모든 슬라이드에 적용된다.
 */
import { splitAlpha, withAlpha } from './color'
import type { LogoStyle } from './logo'
import { MOODS, type MoodId } from './moods'
import { makePalette, prefersWhite, type ColorName, type Ground, type Palette } from './palette'

export {
  DEFAULT_LOGO,
  LOGO_TONES,
  ownStyle,
  type LogoFlow,
  type LogoPlace,
  type LogoStyle,
  type LogoTone
} from './logo'
export type { MoodId } from './moods'
export { prefersWhite, type ColorName, type Ground } from './palette'
export { averageColor, fromHsv, splitAlpha, toHsv, withAlpha, type Hsv } from './color'

export interface Picture {
  src: string
  w: number
  h: number
}
export interface Theme {
  mood: MoodId
  /** 지금 보이는 메인색 */
  main: string
  /** 바꿔 가며 볼 메인색들. 없으면 main 하나 */
  mains?: string[]
  /** 슬라이드의 바탕. 글자, 카드, 선의 색도 여기에 맞춰진다 */
  ground: Ground
  /** null이면 무드의 글꼴 */
  titleFont: string | null
  bodyFont: string | null
  logo: Picture | null
  /** 로고를 기본과 다르게 보이는 값 */
  logoStyle?: Partial<LogoStyle>
}
export const DEFAULT_THEME: Theme = {
  mood: 'basic',
  main: '#2b6496',
  ground: 'pale',
  titleFont: null,
  bodyFont: null,
  logo: null
}

/** 정한 메인색 모두. 지금 색은 늘 들어 있다 */
export const mainsOf = ({ main, mains = [] }: Theme) => (mains.includes(main) ? mains : [main, ...mains.slice(1)])
/** 거래처의 디자인으로 시작할 때. 설정에서 어느 색을 보고 있었든 첫 메인색을 보인다 */
export const startTheme = (theme: Theme): Theme => ({ ...theme, main: mainsOf(theme)[0] })

const sameMains = (a: Theme, b: Theme) => mainsOf(a).join() === mainsOf(b).join()
/** 거래처의 색이 바뀌었을 때 글이 따라 입는 디자인. 색을 따로 정한 글은 그대로 둔다 */
export function followMains(theme: Theme, before: Theme, after: Theme): Theme {
  // 거래처의 색을 정하기 전에 만든 글은 앱의 처음 색으로 남아 있다
  const follows = [before, DEFAULT_THEME].some(from => sameMains(theme, from))
  if (!follows || sameMains(theme, after)) return theme
  const mains = mainsOf(after)
  return { ...theme, main: mains[mainsOf(theme).indexOf(theme.main)] ?? mains[0], mains }
}

let cached: { main: string; mood: MoodId; palettes: Partial<Record<Ground, Palette>> } | null = null
function paletteOf({ main, mood, ground }: Theme) {
  if (cached?.main !== main || cached.mood !== mood) cached = { main, mood, palettes: {} }
  return (cached.palettes[ground] ??= makePalette(main, MOODS[mood], ground))
}

/** 요소에 저장하는 색 이름. color('main') = var(--c-main) */
export const color = (name: ColorName) => `var(--c-${name})`
export const COLOR_NAMES: Record<ColorName, string> = {
  ink: '글자색',
  sub: '연한 글자색',
  white: '흰색',
  paper: '기본 바탕색',
  field: '카드 바탕색',
  soft: '연한 면',
  card: '카드',
  tint: '연한 메인색',
  fade: '번지는 메인색',
  main: '메인색',
  deep: '진한 메인색',
  mainText: '메인색 글자',
  onMain: '메인색 위 글자',
  shade: '사진을 덮는 색',
  onShade: '사진을 덮은 색 위 글자',
  line: '구분선',
  edge: '연한 테두리',
  photo: '사진 자리',
  photoIcon: '사진 자리 그림'
}
/** 화면에서 고를 수 있는 색 */
export const PALETTE = (['ink', 'sub', 'white', 'paper', 'soft', 'tint', 'main', 'deep'] as const).map(color)
/** 실제 색. 이름이 아니면 그대로 돌려준다 */
export const resolveColor = (value: string, theme: Theme) => {
  const name = /^var\(--c-(\w+)\)$/.exec(value)?.[1]
  return name ? paletteOf(theme)[name as ColorName] : value
}
/** 캔버스에 칠할 수 있는 색. 진하기는 남긴다 */
export function paint(value: string, theme: Theme) {
  const { color: base, alpha } = splitAlpha(value)
  return withAlpha(resolveColor(base, theme), alpha)
}

export const FONT = { title: 'var(--f-title)', body: 'var(--f-body)' }
export const FONT_NAMES = [
  { value: FONT.title, name: '제목 글꼴' },
  { value: FONT.body, name: '본문 글꼴' }
]
export const fontsOf = (theme: Theme) => ({
  title: theme.titleFont ?? MOODS[theme.mood].titleFont,
  body: theme.bodyFont ?? MOODS[theme.mood].bodyFont
})
/** 제목 글꼴, 본문 글꼴이 지금 가리키는 글꼴. 직접 고른 글꼴은 그대로 */
export const familyOf = (value: string, theme: Theme) => {
  const { title, body } = fontsOf(theme)
  return value === FONT.title ? title : value === FONT.body ? body : value
}
/** CSS에 적을 글꼴 이름 */
export const cssFont = (value: string) =>
  Object.values(FONT).includes(value) ? value : `'${value.replace(/['"<>&;]/g, '')}'`

/** 형광펜의 진하기(%). 글자가 밝으면 읽히도록 옅게 칠한다 */
const markDepth = ({ ink }: Palette) => (prefersWhite(ink) ? 100 : 35)

/** 슬라이드 바탕에 거는 CSS 변수 */
export function themeVars(theme: Theme): Record<string, string> {
  const { title, body } = fontsOf(theme)
  const palette = paletteOf(theme)
  const colors = Object.entries(palette).map(([name, value]) => [`--c-${name}`, value])
  return {
    ...Object.fromEntries(colors),
    '--highlight-depth': `${markDepth(palette)}%`,
    '--f-title': cssFont(title),
    '--f-body': cssFont(body)
  }
}
