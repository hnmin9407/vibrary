/** 원고 편집기의 고정값 */
import { ENDING_LIST } from './endings'

/** 본문의 기본 정렬 */
export const DEFAULT_ALIGN = 'center'
export const TEXT_COLORS = ['#d64545', '#c2552d', '#1f6f5c', '#2b6496', '#6a4c93', '#7d8490']
export const HIGHLIGHT_COLORS = ['#fff1a8', '#cfe8dc', '#d5e5f2', '#f8d7d0']

/** 종이를 크게 보는 범위 */
export const PAPER_ZOOM = { min: 0.5, max: 2, step: 0.1 }

/** 인용구의 모양. 첫째가 기본 */
export const QUOTES = [
  { look: 'marks', name: '따옴표' },
  { look: 'line', name: '세로선' },
  { look: 'frame', name: '테두리' }
] as const
export type QuoteLook = (typeof QUOTES)[number]['look']

/** 글이 아닌 것이 들어갈 자리의 이름. 이미지 자리는 이름 대신 차례가 붙는다 */
export const PLACES = [
  '메디컬 삽화',
  '병원 이미지',
  '유튜브 영상',
  '원장 프로필 카드',
  ...ENDING_LIST.map(({ name }) => name)
]

/** 모바일 화면에서 한 줄에 들어가는 글자의 폭(em). 모바일 종이(paper.css)의 폭과 글자 크기에서 나온다 */
export const MOBILE_LINE = { paragraph: 20, quote: 15, indent: 1.6 }

/** 새로 넣는 표. 첫 줄은 머리글 */
const row = (cell: string) => ({
  type: 'tableRow',
  content: Array.from({ length: 3 }, () => ({ type: cell, content: [{ type: 'paragraph' }] }))
})
export const NEW_TABLE = { type: 'table', content: [row('tableHeader'), row('tableCell'), row('tableCell')] }

/** 저장하는 .docx. 글자 크기는 pt, picture는 이미지의 가장 큰 폭(px) */
export const DOCX = {
  font: '맑은 고딕',
  title: 12,
  body: 10,
  picture: 480,
  place: '#ff0000',
  line: '#b3b9c8',
  head: '#f3f4f8'
}
/** 네이버에 붙여 넣는 소제목의 크기(px) */
export const HEADING_PX = 19
