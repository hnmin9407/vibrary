/** 레이아웃과 무관한 슬라이드의 내용. 레이아웃을 바꿔도 이 내용이 이어진다 */
import type { Size } from './geometry'
import type { LogoStyle, Picture } from './theme'

/** AI에게 그림을 부탁한 말 */
export interface PictureAsk {
  /** 원고를 바탕으로 AI가 적은 말 */
  prompt: string
  /** 직접 덧붙인 의견 */
  note: string
}
export interface Photo {
  src: string | null
  px: number
  py: number
  zoom?: number
  ask?: PictureAsk
}
export interface Item {
  icon?: string
  /** 오해와 진실에서 쓰는 O·X 표시. 아이콘 이름 */
  mark?: string
  title?: string
  body?: string
  extra?: string
  more?: string
  photo?: Photo
  photoB?: Photo
}
export interface Content {
  /** 제목으로 이어지는 말. 이어지지 않으면 비워 둔다 */
  lead?: string
  title?: string
  sub?: string
  /** 슬라이드를 맺는 한 줄 */
  foot?: string
  /** 분류나 직함 */
  tag?: string
  /** 병원이나 원장 이름 */
  by?: string
  /** 비교하는 두 쪽이나 표의 칸 이름 */
  headA?: string
  headB?: string
  headC?: string
  photo?: Photo
  photoB?: Photo
  items?: Item[]
}
export type Field = Exclude<keyof Content, 'items'>
export type ItemField = keyof Item

export interface LayoutRef {
  id: string
  /** 직접 정한 한 줄 개수와 간격 */
  cols?: number
  gap?: number
  /** 사진의 크기를 레이아웃이 정한 것보다 키운 만큼. 줄였으면 음수 */
  photo?: Size
  /** 이 슬라이드에만 쓰는 로고 */
  logo?: Picture
  /** 이 슬라이드에서만 다르게 보이는 로고의 값 */
  logoStyle?: Partial<LogoStyle>
}
