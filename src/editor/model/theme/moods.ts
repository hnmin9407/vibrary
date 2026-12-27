/** 무드: 글꼴, 글자 크기, 여백, 모서리를 한 번에 정하는 묶음. 레이아웃은 이 값만 보고 그린다 */
import { DEFAULT_FONT, WEIGHT_BOLD } from '../../config'
import type { Ground } from './palette'

/** 글자 크기는 네 단계만 쓴다 */
export type TextStep = 'cover' | 'title' | 'item' | 'body'
interface TextSpec {
  fs: number
  fw: number
  lh: number
  /** 글자 크기에 대한 비율 */
  ls: number
}
/** 로고가 놓이는 줄. edge: 슬라이드 끝과의 거리, gap: 내용과의 간격 */
interface LogoRow {
  edge: number
  gap: number
}
export interface Mood {
  name: string
  titleFont: string
  bodyFont: string
  /** 슬라이드 좌우 여백 */
  margin: number
  /** 슬라이드 위아래 여백 */
  edge: number
  logoRow: Record<'top' | 'bottom', LogoRow>
  /** 제목과 내용, 내용과 맺음말의 간격 */
  gap: number
  /** 카드의 모서리 */
  radius: number
  /** 배치하는 방식. cards: 여백 안에 놓은 카드, grid: 슬라이드 끝까지 뻗는 얇은 선으로 나눈 칸 */
  arrangement: 'cards' | 'grid'
  /** 메인색과 무관하게 정한 바탕과 선의 색. 적지 않으면 메인색에서 나온다 */
  colors: Partial<Record<Ground, { paper?: string; line?: string }>>
  text: Record<TextStep, TextSpec>
}
export type MoodId = 'basic' | 'line'
const basic: Mood = {
  name: '기본',
  titleFont: DEFAULT_FONT,
  bodyFont: DEFAULT_FONT,
  margin: 64,
  edge: 60,
  logoRow: { top: { edge: 52, gap: 28 }, bottom: { edge: 36, gap: 32 } },
  gap: 56,
  radius: 24,
  arrangement: 'cards',
  colors: {},
  text: {
    cover: { fs: 108, fw: WEIGHT_BOLD, lh: 1.22, ls: -0.045 },
    title: { fs: 73, fw: WEIGHT_BOLD, lh: 1.3, ls: -0.04 },
    item: { fs: 36, fw: 400, lh: 1.4, ls: -0.025 },
    body: { fs: 28, fw: 400, lh: 1.55, ls: -0.025 }
  }
}
const line: Mood = {
  ...basic,
  name: '얇은 선',
  margin: 60,
  logoRow: { top: { edge: 52, gap: 28 }, bottom: { edge: 26, gap: 26 } },
  gap: 44,
  radius: 0,
  arrangement: 'grid',
  colors: {
    white: { line: '#8a8a8a' },
    pale: { line: '#8a8a8a' },
    dark: { paper: '#1a1b1d', line: '#7c7f83' }
  },
  text: {
    ...basic.text,
    cover: { fs: 148, fw: WEIGHT_BOLD, lh: 1.06, ls: -0.045 },
    title: { fs: 84, fw: WEIGHT_BOLD, lh: 1.16, ls: -0.04 }
  }
}
export const MOODS: Record<MoodId, Mood> = { basic, line }
