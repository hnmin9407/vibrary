import { ENDING_LIST } from '../manuscript/endings'
import type { Account, Task } from '../storage/account'
import type { Brief, Writing } from './types'

const TEXT_MODELS = [
  { value: 'gemini-4-neon', name: 'Neon' },
  { value: 'gemini-4-carbon', name: 'Carbon' },
  { value: 'gemini-helium', name: 'Helium' },
  { value: 'gemini-4-hydrogen', name: 'Hydrogen' }
]
const PICTURE_MODELS = [
  { value: 'gemini-nano-banana-3', name: 'Nano Banana 3' },
  { value: 'gemini-nano-banana-2.1', name: 'Nano Banana 2.1' },
  { value: 'gemini-3-pro-image', name: 'Nano Banana Pro' },
  { value: 'gemini-3.1-flash-image', name: 'Nano Banana 2' }
]
/** 일마다 고를 수 있는 Gemini 모델. 첫째가 기본 */
export const TASKS: { task: Task; name: string; models: { value: string; name: string }[] }[] = [
  { task: 'plans', name: '구성안', models: TEXT_MODELS },
  { task: 'draft', name: '원고', models: TEXT_MODELS },
  { task: 'shots', name: '이미지 구성', models: TEXT_MODELS },
  { task: 'picture', name: '이미지', models: PICTURE_MODELS }
]
export const DEFAULT_MODELS = Object.fromEntries(
  TASKS.map(({ task, models }) => [task, models[0].value])
) as Account['models']
/** 화면에 보이는 모델의 이름 */
export const modelName = (model: string) =>
  TASKS.flatMap(({ models }) => models).find(({ value }) => value === model)?.name ?? model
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
  endings: Object.fromEntries(ENDING_LIST.map(({ id, usual }) => [id, { on: usual, link: '' }])) as Writing['endings'],
  order: ENDING_LIST.map(({ id }) => id)
}
export const NEW_BRIEF: Brief = { topic: '', keyword: '', opinion: '', extras: {}, plans: [], used: null }
