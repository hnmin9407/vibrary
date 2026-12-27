import { ENDING_LIST } from '../manuscript/endings'
import type { Brief, Writing } from './types'

/** 글을 쓰는 Gemini 모델. 첫째가 기본 */
export const MODELS = [
  { value: 'gemini-4-neon', name: 'Neon' },
  { value: 'gemini-4-carbon', name: 'Carbon' },
  { value: 'gemini-helium', name: 'Helium' }
]
export const PLAN_COUNT = 3
/** 구성이 겹치지 않는지 살펴볼 같은 거래처의 지난 글 수 */
export const RECENT_WORKS = 5

export const NEW_WRITING: Writing = {
  doctor: '',
  field: '',
  focus: '',
  services: '',
  strengths: '',
  avoid: '',
  include: '',
  extras: { illustration: true, doctor: true, youtube: false, strength: true },
  channel: '',
  endings: Object.fromEntries(ENDING_LIST.map(({ id, usual }) => [id, { on: usual, link: '' }])) as Writing['endings']
}
export const NEW_BRIEF: Brief = { topic: '', keyword: '', opinion: '', extras: {}, plans: [], used: null }
