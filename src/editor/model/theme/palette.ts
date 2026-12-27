/** 메인색에서 나오는 색 묶음. 슬라이드의 바탕(흰색, 연한, 어두운, 메인색)마다 하나씩 있다 */
import { contrast, mix, readable } from './color'
import type { Mood } from './moods'

export type Ground = 'white' | 'pale' | 'dark' | 'main'

const WHITE = '#ffffff'
const BLACK = '#121416'
/** 어두운 바탕과 그 위의 글자 */
const NIGHT = '#17191c'
const SNOW = '#f3f5f6'
/** 작은 글자가 읽히는 명도 대비 */
const TEXT_CONTRAST = 4.5
const DEEP_CONTRAST = 9
/** 메인색 바탕에 놓이는 글자의 명도 대비. 가장 작은 글자도 큰 글자의 기준에 든다 */
const LARGE_CONTRAST = 3
/** 바탕과 같은 색으로 사진을 덮을 때 바탕과도 구분되는 명도 대비 */
const SHADE_CONTRAST = 7
/** 선과 면이 바탕과 구분되는 명도 대비 */
const SHAPE_CONTRAST = 2.4
/** 색을 칠한 면의 굵은 글자는 대비가 이만큼만 되어도 검정보다 흰색이 또렷해 보인다 */
const WHITE_CONTRAST = 2.5

/** 이 색 위에서는 검정보다 흰색이 어울린다 */
export const prefersWhite = (bg: string) => contrast(WHITE, bg) >= WHITE_CONTRAST
const onColor = (bg: string) => (prefersWhite(bg) ? WHITE : BLACK)

/** 글자가 놓이는 사진을 덮는 색과 그 위의 글자 */
const shadeOf = (color: string, ratio = TEXT_CONTRAST) => {
  const onShade = onColor(color)
  return { shade: readable(color, onShade, BLACK, ratio), onShade }
}

function brightPalette(main: string) {
  const tint = mix(main, WHITE, 0.16)
  return {
    main,
    white: WHITE,
    ink: BLACK,
    sub: readable('#6b7076', tint, BLACK, TEXT_CONTRAST),
    /** 바탕에 쓰는 메인색 글자. 읽히지 않는 색이면 읽힐 때까지 바뀐다 */
    mainText: readable(main, tint, BLACK, TEXT_CONTRAST),
    onMain: onColor(main),
    ...shadeOf(main),
    /** 슬라이드의 기본 바탕. 블로그의 흰 바탕과 구분된다 */
    paper: mix(main, WHITE, 0.05),
    /** 카드가 놓이는 바탕 */
    field: mix(main, WHITE, 0.1),
    card: WHITE,
    /** paper에 놓이는 면 */
    soft: mix(main, WHITE, 0.1),
    tint,
    /** 바탕 아래쪽에 번지는 색 */
    fade: tint,
    line: mix(main, '#c9cdd2', 0.1),
    /** 연한 테두리 */
    edge: mix(main, WHITE, 0.36),
    deep: readable(mix(main, BLACK, 0.6), WHITE, BLACK, DEEP_CONTRAST),
    photo: mix(main, '#cfd4d8', 0.12),
    photoIcon: WHITE
  }
}
export type Palette = ReturnType<typeof brightPalette>
export type ColorName = keyof Palette

/** 바탕이 모두 흰색이므로 카드에 옅은 색을 준다 */
const whitePalette = (main: string): Palette => ({
  ...brightPalette(main),
  paper: WHITE,
  field: WHITE,
  fade: WHITE,
  card: mix(main, WHITE, 0.07)
})
function darkPalette(main: string): Palette {
  const paper = mix(main, NIGHT, 0.06)
  const tint = mix(main, NIGHT, 0.26)
  const shown = readable(main, paper, WHITE, SHAPE_CONTRAST)
  const surface = mix(main, '#282b2f', 0.1)
  /** 글자가 놓이는 면 모두에서 읽히게 한다 */
  const legible = (color: string) =>
    [tint, surface].reduce((text, face) => readable(text, face, WHITE, TEXT_CONTRAST), color)
  return {
    main: shown,
    white: WHITE,
    ink: SNOW,
    sub: legible('#a3a9af'),
    mainText: legible(main),
    onMain: onColor(shown),
    ...shadeOf(shown),
    paper,
    field: paper,
    card: surface,
    soft: surface,
    tint,
    fade: tint,
    line: mix(main, '#4b5157', 0.1),
    edge: mix(main, NIGHT, 0.5),
    deep: readable(mix(main, BLACK, 0.6), WHITE, BLACK, DEEP_CONTRAST),
    photo: mix(main, '#383d42', 0.12),
    photoIcon: mix(main, '#6a7178', 0.12)
  }
}
/** 메인색을 바탕에 깔고, 메인색으로 칠하던 것은 글자색으로 뒤집는다 */
function mainPalette(main: string): Palette {
  const ink = onColor(main)
  /** 글자와 반대쪽. 면이 이쪽으로 갈수록 글자가 또렷해진다 */
  const away = ink === WHITE ? BLACK : WHITE
  const paper = readable(main, ink, away, LARGE_CONTRAST)
  const face = (depth: number) => mix(away, paper, depth)
  const over = (depth: number) => mix(ink, paper, depth)
  const legible = (color: string) => readable(color, paper, ink, LARGE_CONTRAST)
  return {
    main: ink,
    white: WHITE,
    ink,
    sub: legible(over(0.78)),
    mainText: legible(over(0.68)),
    onMain: readable(paper, ink, BLACK, TEXT_CONTRAST),
    ...shadeOf(mix(main, BLACK, 0.7), SHADE_CONTRAST),
    paper,
    field: paper,
    card: face(0.14),
    soft: face(0.14),
    tint: face(0.2),
    fade: face(0.08),
    line: over(0.5),
    edge: over(0.6),
    deep: readable(mix(main, BLACK, 0.6), WHITE, BLACK, DEEP_CONTRAST),
    photo: face(0.24),
    photoIcon: over(0.5)
  }
}
const PALETTES: Record<Ground, (main: string) => Palette> = {
  white: whitePalette,
  pale: brightPalette,
  dark: darkPalette,
  main: mainPalette
}
export const makePalette = (main: string, { colors }: Mood, ground: Ground): Palette => ({
  ...PALETTES[ground](main),
  ...colors[ground]
})
