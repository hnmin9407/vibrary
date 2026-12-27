/** 원고로 만드는 이미지들. 만들기 전에 확인하고 고친다 */
import type { Content } from '../editor/model/content'
import type { Size } from '../editor/model/geometry'
import type { Label } from './placing'
import type { SlideKind } from '../editor/model/types'

/** slide: 글을 요약한 스튜디오 이미지, illustration: 메디컬 삽화, doctor: 병원 이미지. 올려 둔 것이 없으면 그린다 */
export type ShotKind = 'slide' | SlideKind
export interface Shot {
  id: string
  kind: ShotKind
  layout: string
  /** 올려 둔 병원 이미지의 id. 있으면 그리지 않는다 */
  photo?: string
  content: Content
  /** 원고를 바탕으로 AI가 적은, 그림을 부탁하는 말. 그림이 들어가지 않는 레이아웃이면 빈 글 */
  prompt: string
  /** 직접 덧붙인 의견 */
  note?: string
  /** 메디컬 삽화의 비율과, 그림 위에 이름을 붙일 부위들 */
  ratio?: string
  labels?: string[]
  /** 그림을 만들지 */
  on: boolean
}
/** 이름을 붙일 부위. 자리는 그림의 가로와 세로에 견준 비율(0~1) */
export interface Part {
  name: string
  point: { x: number; y: number }
  /** 가로로 쌓인 층이면 그 위와 아래 */
  span?: [top: number, bottom: number]
}
/** 만든 그림 */
export interface Drawn {
  src: string
  /** 메디컬 삽화의 크기와 이름표 */
  size?: Size
  labels?: Label[]
}
export interface ImagePlan {
  id: string
  /** 모든 그림에 덧붙이는 의견 */
  note?: string
  shots: Shot[]
}
