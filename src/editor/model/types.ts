import type { Content, Field, Item, LayoutRef, PictureAsk } from './content'
import type { LogoTone, Theme } from './theme'

/** 슬라이드의 모든 것은 같은 '요소'다. 레이아웃에서 왔는지, 직접 추가했는지 구분하지 않는다. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

interface Base extends Rect {
  id: string
  name?: string
  /** 레이아웃에서 맡은 자리. 직접 추가한 요소에는 없다 */
  slot?: string
  /** 속한 묶음. 없으면 null */
  gid: string | null
  /** 위치, 크기, 순서를 바꾸거나 지울 수 없다. 글, 사진, 꾸밈은 바꿀 수 있다 */
  locked?: boolean
  hidden?: boolean
  /** 직접 넣은 요소의 처음 모양. 레이아웃이 놓은 아이콘은 처음 아이콘만 */
  made?: Partial<Rect> & Record<string, unknown>
  opacity: number
}

export type Align = 'left' | 'center' | 'right'

export interface TextEl extends Base {
  type: 'text'
  /** 부분 꾸밈이 들어간 글. richtext.ts의 clean()을 거친 값만 저장한다 */
  html: string
  /** true: 글 길이만큼만 차지(x는 정렬 기준점). false: w 안에서 줄바꿈 */
  hug: boolean
  fs: number
  ff: string
  fw: number
  color: string
  align: Align
  lh: number
  ls: number
}
export type Side = 'left' | 'right' | 'top' | 'bottom'
export interface ShapeEl extends Base {
  type: 'shape'
  kind: 'rect' | 'ellipse'
  fill: string | null
  stroke: string | null
  sw: number
  /** 점선 테두리 */
  dash?: boolean
  radius: number
  /** 둥글게 할 쪽. 없으면 전부 */
  corners?: Side
  /** 목록 항목의 바탕. 누르면 바탕 대신 항목(카드) 전체가 선택된다 */
  role?: 'bg'
}
/** (x, y)에서 (x+w, y+h)까지. w, h는 음수일 수 있다 */
export interface LineEl extends Base {
  type: 'line'
  stroke: string
  sw: number
  dash: boolean
}
export interface ImageEl extends Base {
  type: 'image'
  src: string | null
  /** 이 자리의 그림을 AI에게 부탁한 말 */
  ask?: PictureAsk
  logo?: boolean
  logoTone?: LogoTone
  fit: 'cover' | 'contain'
  px: number
  py: number
  /** 칸 안에서의 사진 크기(%). 없으면 맞춤 크기 그대로 */
  zoom?: number
  /** 아래에 놓인 것과 섞는 방식. 없으면 표준 */
  blend?: Blend
  radius: number
  /** 둥글게 할 쪽. 없으면 전부 */
  corners?: Side
  /** 바탕으로 스며드는 쪽 */
  fade?: Side
  dark: number
  /** 덮는 색. 없으면 검정 */
  tone?: string
  /** 덮는 쪽. 없으면 전체 */
  shade?: 'top' | 'bottom'
  /** 덮는 색이 번지는 높이(%). 없으면 기본 높이 */
  reach?: number
  blur: number
  gray: boolean
}
export interface IconEl extends Base {
  type: 'icon'
  icon: string
  color: string
  sw: number
  /** 시계 방향으로 돌린 각도 */
  turn?: number
}
export type El = TextEl | ShapeEl | LineEl | ImageEl | IconEl

/**
 * bundle: 사용자가 묶은 것. 누르면 하나로 선택된다.
 * list:   간격이 자동으로 맞춰지는 목록. 안의 요소는 바로 선택된다.
 * item:   목록의 항목(카드) 하나.
 */
export interface Group {
  id: string
  kind: 'bundle' | 'list' | 'item'
  name: string
  gid: string | null
  slot?: string
  list?: ListLayout
  /** item: 현재 칸의 위치와 크기 */
  cell?: Rect
}
export interface ListLayout {
  x: number
  y: number
  w: number
  cellH: number
  minH: number
  cols: number
  gap: number
  /** 바둑판이 아니라 레이아웃이 정한 자리에 놓인다 */
  free?: boolean
  items: string[]
  /** 직접 넣은 목록의 처음 모양 */
  made?: Pick<ListLayout, 'x' | 'y' | 'w' | 'cellH' | 'cols' | 'gap'>
}

export type Blend =
  'normal' | 'multiply' | 'darken' | 'screen' | 'lighten' | 'overlay' | 'soft-light' | 'hard-light' | 'luminosity'
/** 칸 안에서 사진이 보이는 자리와 크기(%) */
export interface PhotoPlace {
  px: number
  py: number
  zoom: number
}
/** 자리와 크기가 적혀 있지 않으면 가운데에 가득 채운다 */
export interface BackdropPhoto extends Partial<PhotoPlace> {
  src: string
  /** 0~100 */
  opacity: number
  blur: number
  /** 바탕색과 섞는 방식 */
  blend: Blend
  /** 바탕색으로 스며드는 쪽 */
  fade?: Side
}
/** 아래에서부터 바탕색, 바탕 이미지, 번지는 색, 요소 순서로 놓인다 */
/** looks: 자리마다 직접 바꾼 꾸밈 */
export interface AsideItem {
  content: Item
  looks: Record<string, Partial<El>>
}
/** 스튜디오 이미지가 아닌 슬라이드의 종류. 원고의 같은 이름 자리에 보인다 */
export type SlideKind = 'illustration' | 'doctor'
export interface Slide {
  id: string
  kind?: SlideKind
  /** 그림에 맞춘 높이. 없으면 글 전체의 높이 */
  h?: number
  /** 거래처에 올려 둔 병원 이미지로 만들었으면 그 id */
  clinicPhoto?: string
  /** 글 전체의 디자인과 다르게 정한 값 */
  look?: Partial<Theme>
  bg: string
  bgPhoto?: BackdropPhoto
  /** 아래로 갈수록 번지는 색. 없으면 bg 한 가지 */
  bgTo?: string
  /** 번지는 색이 사진 위로도 덮인다 */
  bgOver?: boolean
  /** 번지는 색이 아래에서 올라오는 높이(%) */
  bgReach?: number
  els: El[]
  groups: Record<string, Group>
  layout: LayoutRef
  /** 레이아웃을 바꿀 때 이어 쓰려고 보관하는 내용. 지금 레이아웃에 보이지 않는 것도 남는다 */
  spare: Content
  /** 꺼 둔 글과 그 꾸밈 */
  aside?: Partial<Record<Field, Pick<TextEl, 'html'> & Partial<TextEl>>>
  /** 개수를 줄일 때 빠진 항목. 다시 늘리면 앞에서부터 되살린다 */
  asideItems?: AsideItem[]
}
export interface Doc {
  v: 14
  w: number
  h: number
  theme: Theme
  slides: Slide[]
}

/** 글자가 실제로 차지하는 영역. 요소의 (x, y) 기준 */
export type Measure = (id: string) => Rect | undefined
