import type { ShotKind } from './types'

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
/** 썸네일에 쓰는, 원고 제목을 줄인 글의 길이 */
export const COVER_TITLE_MAX = 26
/** 그림만 가득 차는 레이아웃 */
export const WHOLE_LAYOUT = 'blank'
/** 메디컬 삽화는 그림 하나로 만들고, 겹친 층에 이름을 붙일 때만 레이아웃에 넣는다 */
export const ILLUSTRATION_LAYOUTS = [WHOLE_LAYOUT, 'layers']

/** 메디컬 삽화의 비율. 첫째가 기본 */
export const ILLUSTRATION_RATIOS = ['3:2', '4:3', '16:9', '1:1']
/** 삽화 하나에 붙이는 이름표의 수 */
export const LABELS_MAX = 4

/** 모든 비율에서 같은 슬라이드의 폭 */
export const SLIDE_WIDTH = 1080
/** 삽화 아래에 로고가 놓일 만큼 비우는 높이 */
export const LOGO_FOOT = 120

/** 모든 그림에 함께 보내는 말 */
const RULES = `글자, 숫자, 로고, 워터마크를 넣지 않는다.
시술 전후 비교, 피, 상처, 과장된 효과를 그리지 않는다.`
const PHOTO_STYLE = `한국 병원 블로그에 쓰는 밝고 차분한 이미지. 부드러운 자연광, 깨끗한 배경, 절제된 색.
사람은 누구인지 알아볼 수 없게 손, 뒷모습, 옆모습 일부만 보인다.
${RULES}`
export const STYLES: Record<ShotKind, string> = {
  slide: PHOTO_STYLE,
  doctor: PHOTO_STYLE,
  illustration: `한국 병원 블로그에 쓰는 깔끔한 의학 삽화. 절제된 색, 부드러운 명암, 무늬와 그림자가 없는 한 가지 흰 배경.
그림은 가운데에 크게 두고 가장자리에 닿지 않게 한다. 화살표, 가리키는 선, 테두리를 그리지 않는다.
${RULES}`
}

/** AI가 고를 수 있는 레이아웃과 쓰임새. 항목마다 사진이 들어가는 레이아웃은 넣지 않는다 */
export const LAYOUT_USES: Record<string, string> = {
  [COVER_LAYOUT]: '표지. 첫 장에만',
  definition: '한 가지를 그림 하나로 설명',
  signs: '그림 옆에 세 가지까지 나열. 이름은 10자, 설명은 20자 이내의 한 줄로',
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
