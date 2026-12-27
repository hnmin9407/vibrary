/** 편집기에서 쓰는 고정값. 범위와 기본 크기는 모두 여기서만 바꾼다. 색은 model/theme, 글꼴은 fonts.ts에 있다. */

export const RATIOS = [
  { name: '1:1', w: 1080, h: 1080 },
  { name: '4:5', w: 1080, h: 1350 },
  { name: '3:4', w: 1080, h: 1440 }
]
/** 슬라이드 크기의 비율 이름 */
export const ratioOf = ({ w, h }: { w: number; h: number }) => RATIOS.find(r => r.w === w && r.h === h)?.name ?? ''
/** 안내선이 붙는 바깥 여백 */
export const MARGIN = 64
/** 카드 목록이 비워 두는 슬라이드 아래쪽 여백 */
export const LIST_BOTTOM = 40
/** 카드 안 글자가 비워 두는 오른쪽 여백 */
export const CARD_PADDING = 24
/** 로고가 들어가는 가장 큰 크기 */
export const LOGO_MAX = { w: 260, h: 44 }
export const PHOTO_BOX = { w: 640, h: 640 }
/** 같은 자리에 새로 넣거나 복제할 때 비켜 놓는 거리 */
export const OFFSET = 24

/** 메인색과 상관없이 고를 수 있는 색 */
export const SWATCHES = ['#1f6f5c', '#f2c14e', '#d64545']
/** 메인색으로 고르는 색 */
export const BRAND_SWATCHES = ['#2b6496', '#2f5d73', '#1f6f5c', '#6b7f3a', '#c2552d', '#b5476a', '#6a4c93', '#3a3f45']
export const HIGHLIGHTS = ['#fff1a8', '#cfe8dc', '#d5e5f2', '#f8d7d0']

export const DEFAULT_FONT = 'Pretendard Variable'
export const WEIGHTS = [
  { value: 300, name: '얇게' },
  { value: 400, name: '보통' },
  { value: 500, name: '중간' },
  { value: 600, name: '조금 굵게' },
  { value: 700, name: '굵게' },
  { value: 800, name: '아주 굵게' },
  { value: 900, name: '가장 굵게' }
]
export const WEIGHT_LIGHT = 300
export const WEIGHT_NORMAL = 500
export const WEIGHT_BOLD = 700

/** 패널에서 조절할 수 있는 범위와, 목록에서 고르는 자주 쓰는 값(presets) */
export const RANGE = {
  fontSize: { min: 10, max: 400, presets: [20, 24, 28, 32, 36, 42, 48, 56, 64, 72, 84, 96, 120] },
  // 최솟값은 vite.config.ts에서 맞춘 글꼴 높이(1.05배)와 같아야 줄이 겹치지 않는다
  lineHeight: { min: 1.05, max: 2.2, step: 0.05, presets: [1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2] },
  letterSpacing: { min: -6, max: 20, step: 0.5, presets: [-5, -4, -3, -2, -1, 0, 1, 2, 4] },
  reach: { min: 10, max: 100, unit: '%', presets: [20, 40, 60, 80, 100] },
  opacity: { min: 5, max: 100, unit: '%', presets: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
  size: { min: 8 },
  position: { min: 0, max: 100, presets: [0, 25, 50, 75, 100] },
  logoScale: { min: 50, max: 200, step: 10, unit: '%', presets: [50, 80, 100, 120, 150, 200] },
  photoZoom: { min: 10, max: 300, unit: '%', presets: [50, 75, 100, 125, 150, 200, 300] },
  photoRadius: { min: 0, max: 300, presets: [0, 8, 16, 24, 32, 48, 64, 100] },
  shapeRadius: { min: 0, max: 200, presets: [0, 8, 16, 24, 32, 48, 64, 100] },
  dark: { min: 0, max: 90, unit: '%', presets: [0, 10, 20, 30, 40, 50, 60, 80] },
  blur: { min: 0, max: 40, presets: [0, 2, 4, 8, 12, 16, 24, 40] },
  stroke: { min: 1, max: 40, presets: [1, 2, 3, 4, 6, 8, 12, 20] },
  iconTurn: { min: 0, max: 360, step: 5, unit: '°', presets: [0, 45, 90, 135, 180, 225, 270, 315] },
  iconStroke: { min: 0.5, max: 4, step: 0.25, presets: [1, 1.5, 2, 2.5, 3, 4] },
  listGap: { min: 0, max: 80, presets: [0, 8, 16, 24, 32, 48, 64] }
}
/** 레이아웃의 항목은 이보다 줄이지 않는다 */
export const MIN_ITEMS = 2
export const LIST_COLUMNS = [1, 2, 3, 4]
export const DEFAULT_STROKE = 4
/** 오버레이 색이 아래에서 올라오는 높이(%) */
export const DEFAULT_REACH = 80
/** 사진을 위나 아래에서 덮는 색이 번지는 높이(%) */
export const DEFAULT_SHADE_REACH = 75
/** 바탕을 슬라이드 밖까지 까는 폭 */
export const GROUND_BLEED = 8
/** 스며드는 사진이 다 또렷해지는 곳(%). 스며드는 쪽 끝에서 잰다 */
export const FADE_SOLID = 60
/** 칸에 맞춘 사진 크기(%) */
export const DEFAULT_ZOOM = 100
/** 사진이 칸 가운데에 놓이는 위치(%) */
export const PHOTO_CENTER = 50

/** 마우스 조작. 거리는 화면 px, 시간은 ms */
export const POINTER = {
  doubleMs: 380,
  /** 두 번 누르기가 아닌 것으로 보고 아래 요소를 고르기까지 */
  pickNextMs: 280,
  holdMs: 300,
  dragStart: 3,
  sameSpot: 6,
  hitSlop: 7,
  snap: 6,
  minResize: 12,
  minLine: 8
}
/** 사진을 끌며 휠을 굴릴 때. step: 한 번에 바뀌는 크기(%), turn: 한 번으로 치는 휠의 움직임 */
export const PHOTO_WHEEL = { step: 10, turn: 50 }
export const NUDGE = { step: 1, big: 10 }
export const ZOOM = { min: 0.2, max: 2, step: 0.1, fitMax: 1 }
/** 화면에 맞출 때 슬라이드 둘레에 남기는 폭. 아래에는 슬라이드 목록이 있다 */
export const STAGE_ROOM = { w: 88, h: 140 }
/** 이 시간 안에 이어진 같은 조작은 되돌리기 한 단계로 묶는다 */
export const MERGE_MS = { change: 900, typing: 700 }
export const HISTORY_LIMIT = 200
export const AUTOSAVE_MS = 700
/** 바뀐 글자가 그려지고 크기가 측정될 때까지 기다리는 시간과 다시 맞추는 횟수 */
export const FIT_TEXT = { settleMs: 40, tries: 3 }
export const TOAST_MS = 2000
/** 글꼴을 이만큼 기다려도 오지 않으면 그대로 진행한다 */
export const FONT_WAIT_MS = 3000
