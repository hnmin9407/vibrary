/** 거래처의 원고 설정과, 글 하나를 쓰기 전에 정하는 것 */

import type { EndingId } from '../manuscript/endings'
import type { ImagePlan } from '../imaging/types'

/** 스튜디오 이미지 말고 글에 넣을 것 */
export interface Extras {
  illustration: boolean
  /** 병원 이미지 */
  doctor: boolean
  youtube: boolean
  /** 병원의 강점과 진료 방식. 빼면 일반적인 의학 상식만 쓴다 */
  strength: boolean
}
/** 원고 맨 아래에 붙일 것 하나 */
export interface Ending {
  on: boolean
  /** 함께 적어 둘 주소나 번호 */
  link: string
}
export interface Writing {
  doctor: string
  field: string
  /** 주력으로 하는 시술과 수술 */
  focus: string
  /** 하고 있는 모든 진료 */
  services: string
  /** 병원의 강점. 강점을 넣는 글에만 쓴다 */
  strengths: string
  avoid: string
  include: string
  extras: Extras
  /** 유튜브 채널의 링크 */
  channel: string
  endings: Record<EndingId, Ending>
  /** 원고 하단에 놓이는 차례 */
  order: EndingId[]
}
export interface PlanSection {
  /** 이 단락부터 시작하는 묶음의 이름. 묶음을 나누지 않으면 빈 글 */
  group: string
  heading: string
  gist: string
}
export interface Plan {
  /** 다른 구성안과 구분되는 관점 */
  angle: string
  /** 글을 여는 방식 */
  opening: string
  title: string
  sections: PlanSection[]
  closing: string
}
export interface Brief {
  topic: string
  keyword: string
  opinion: string
  /** 거래처의 설정과 다르게 고른 것 */
  extras: Partial<Extras>
  plans: Plan[]
  /** 원고를 쓴 구성안 */
  used: Plan | null
  /** 원고로 만드는 이미지들 */
  images?: ImagePlan
}
