import { ENDING_LIST } from '../manuscript/endings'
import type { Account, Provider, Task } from '../storage/account'
import type { Brief, Writing } from './types'

export const PROVIDERS: { id: Provider; name: string }[] = [
  { id: 'gemini', name: 'Gemini' },
  { id: 'claude', name: 'Claude' }
]
interface Model {
  value: string
  name: string
  by: Provider
  /** 글이 아니라 그림을 만드는 모델 */
  draws?: boolean
}
/** 고를 수 있는 모델. 곳마다 첫째가 기본 */
const MODELS: Model[] = [
  { value: 'gemini-4-neon', name: 'Neon', by: 'gemini' },
  { value: 'gemini-4-carbon', name: 'Carbon', by: 'gemini' },
  { value: 'gemini-helium', name: 'Helium', by: 'gemini' },
  { value: 'gemini-4-hydrogen', name: 'Hydrogen', by: 'gemini' },
  { value: 'claude-opus-5-6', name: 'Opus 5.6', by: 'claude' },
  { value: 'claude-sonnet-5-6', name: 'Sonnet 5.6', by: 'claude' },
  { value: 'claude-haiku-5-5', name: 'Haiku 5.5', by: 'claude' },
  { value: 'claude-fable-5-2', name: 'Fable 5.2', by: 'claude' },
  { value: 'gemini-nano-banana-3', name: 'Nano Banana 3', by: 'gemini', draws: true },
  { value: 'gemini-nano-banana-2.1', name: 'Nano Banana 2.1', by: 'gemini', draws: true },
  { value: 'gemini-3-pro-image', name: 'Nano Banana Pro', by: 'gemini', draws: true },
  { value: 'gemini-3.1-flash-image', name: 'Nano Banana 2', by: 'gemini', draws: true }
]
export const TASKS: { task: Task; name: string }[] = [
  { task: 'plans', name: '구성안' },
  { task: 'draft', name: '원고' },
  { task: 'shots', name: '이미지 구성' },
  { task: 'picture', name: '이미지' }
]
export const modelsFor = (task: Task, by: Provider) =>
  MODELS.filter(model => model.by === by && !!model.draws === (task === 'picture'))
export const DEFAULT_MODELS = Object.fromEntries(
  TASKS.map(({ task }) => [task, modelsFor(task, 'gemini')[0].value])
) as Account['models']
const modelOf = (value: string) => MODELS.find(model => model.value === value)
/** 화면에 보이는 모델의 이름 */
export const modelName = (value: string) => modelOf(value)?.name ?? value
export const providerOf = (value: string) => modelOf(value)?.by ?? 'gemini'

/** Claude가 답 하나에 쓸 수 있는 가장 긴 길이. 생각하는 것도 들어간다 */
export const CLAUDE_TOKENS = 64000
export const CLAUDE_EFFORT = 'medium'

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
