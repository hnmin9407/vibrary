import type { ShotKind } from './types'

export const IMAGE_MODEL = 'gemini-nano-banana-3'
export const IMAGE_SIZE = '1K'
/** 모델이 그릴 수 있는 가로세로 비율. 그림이 들어갈 자리와 가장 가까운 것을 쓴다 */
export const RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9']
/** 한꺼번에 부탁하는 그림의 수 */
export const AT_ONCE = 2
/** 원고에 이미지 자리가 없을 때 만드는 장수 */
export const SLIDE_COUNT = 5

export const KIND_NAMES: Record<ShotKind, string> = {
  slide: '이미지',
  illustration: '메디컬 삽화',
  doctor: '병원 이미지'
}
export const COVER_LAYOUT = 'cover-photo'
/** 이보다 긴 원고 제목은 줄여서 썸네일에 쓴다 */
export const COVER_TITLE_MAX = 30
/** 그림만 가득 차는 레이아웃 */
export const WHOLE_LAYOUT = 'blank'
/** 메디컬 삽화는 그림 하나로 만들고, 겹친 층에 이름을 붙일 때만 레이아웃에 넣는다 */
export const ILLUSTRATION_LAYOUTS = [WHOLE_LAYOUT, 'layers']

/** 모든 그림에 함께 보내는 말 */
export const STYLE = `한국 병원 블로그에 쓰는 밝고 차분한 이미지. 부드러운 자연광, 깨끗한 배경, 절제된 색.
글자, 숫자, 로고, 워터마크를 넣지 않는다.
사람은 누구인지 알아볼 수 없게 손, 뒷모습, 옆모습 일부만 보인다.
시술 전후 비교, 피, 상처, 과장된 효과를 그리지 않는다.`

/** AI가 고를 수 있는 레이아웃과 쓰임새. 항목마다 사진이 들어가는 레이아웃은 넣지 않는다 */
export const LAYOUT_USES: Record<string, string> = {
  [COVER_LAYOUT]: '표지. 첫 장에만',
  definition: '한 가지를 그림 하나로 설명',
  signs: '그림과 짧은 목록',
  reasons: '가운데 그림과 네 가지 까닭',
  device: '그림과 특징 목록',
  causes: '원인이나 요소를 아이콘으로 나란히',
  cycle: '되풀이되는 순환',
  symptoms: '이름과 설명을 짝지은 목록',
  steps: '순서가 있는 단계',
  summary: '여러 요점을 아이콘 카드로',
  decision: '두 가지 비교. headA와 headB는 양쪽의 이름, 항목의 title은 왼쪽, body는 오른쪽 내용',
  checklist: '스스로 확인하는 목록',
  prevention: '관리 방법 카드',
  qna: '묻고 답하기. title은 질문, body는 짧은 답, extra는 덧붙이는 설명',
  'end-summary': '마무리 정리. 마지막 장에만'
}
