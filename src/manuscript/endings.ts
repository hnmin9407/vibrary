/** 원고 맨 아래에 붙일 수 있는 것. 무엇을 붙일지는 거래처마다 정한다 */
export interface EndingKind {
  name: string
  /** 함께 적어 두는 주소나 번호의 이름. 없으면 적지 않는다 */
  link?: string
  /** 이미지를 올려 두는지 */
  pictured: boolean
  /** 거래처를 처음 만들었을 때 켜져 있는지 */
  usual: boolean
}
export const ENDINGS = {
  intro: { name: '병원 소개 이미지', pictured: true, usual: false },
  homepage: { name: '홈페이지 바로가기 배너', link: '홈페이지 주소', pictured: true, usual: true },
  kakao: { name: '카카오 상담 배너', link: '카카오 상담 주소', pictured: true, usual: false },
  phone: { name: '문의 전화 배너', link: '문의 전화번호', pictured: true, usual: false },
  extra: { name: '추가 이미지', pictured: true, usual: false },
  map: { name: '플레이스 지도', link: '플레이스 주소', pictured: false, usual: true },
  legal: { name: '의료법 준수 이미지', pictured: true, usual: true }
} satisfies Record<string, EndingKind>

export type EndingId = keyof typeof ENDINGS
/** 처음의 차례대로 */
export const ENDING_LIST = (Object.keys(ENDINGS) as EndingId[]).map((id): EndingKind & { id: EndingId } => ({
  id,
  ...ENDINGS[id]
}))
