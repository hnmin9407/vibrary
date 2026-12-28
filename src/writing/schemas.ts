/** AI가 돌려줄 답의 모양 */
import { PLAN_COUNT } from './config'
import type { Plan } from './types'

export const text = (description: string) => ({ type: 'string', description })
export const list = (items: object, more = {}) => ({ type: 'array', items, ...more })
export const object = (properties: Record<string, object>, optional: string[] = []) => ({
  type: 'object',
  properties,
  required: Object.keys(properties).filter(name => !optional.includes(name))
})

const PLAN = object({
  angle: text('다른 구성안과 구분되는 관점. 12자 이내'),
  opening: text('글을 여는 방식. 12자 이내. 예: 환자의 질문, 진료실 장면, 흔한 오해'),
  title: text('글의 제목'),
  sections: list(
    object({
      group: text('이 단락부터 새 묶음이 시작되면 묶음의 이름, 아니면 빈 글'),
      heading: text('소제목'),
      gist: text('이 단락에서 말할 것. 한두 문장')
    })
  ),
  closing: text('글을 맺는 내용. 한 문장')
})
export const PLANS_SCHEMA = object({ plans: list(PLAN, { minItems: PLAN_COUNT, maxItems: PLAN_COUNT }) })
export interface PlansAnswer {
  plans: Plan[]
}

const TEXT_KINDS = ['paragraph', 'question', 'group', 'heading', 'list', 'table'] as const
const BLOCK_KINDS = [...TEXT_KINDS, 'slide', 'illustration', 'doctor', 'youtube'] as const
export interface DraftBlock {
  kind: (typeof BLOCK_KINDS)[number]
  text: string
  rows?: string[][]
}
const TEXT_KIND_NAMES =
  'paragraph 문단, question 대표 질문, group 묶음 이름, heading 소제목, list 한 줄에 하나씩 적은 목록, table 표'
const BODY = '글의 내용. 강조할 구절은 **로 감싼다. 줄은 list에서만 \\n으로 나누고 문단 안에서는 바꾸지 않는다.'
const ROWS = list(list({ type: 'string' }), { description: '표의 줄. 첫 줄은 머리글. table에만 쓴다' })
export interface DraftAnswer {
  title: string
  blocks: DraftBlock[]
}
export const DRAFT_SCHEMA = object({
  title: text('글의 제목'),
  blocks: list(
    object(
      {
        kind: {
          type: 'string',
          enum: BLOCK_KINDS,
          description: `${TEXT_KIND_NAMES}, slide 스튜디오 이미지, illustration 메디컬 삽화, doctor 병원 이미지, youtube 유튜브 영상`
        },
        text: text(`${BODY} slide, illustration, doctor, youtube는 그 이미지에 담을 내용. table은 빈 글`),
        rows: ROWS
      },
      ['rows']
    )
  )
})

/** 원고에서 고쳐 쓸 곳의 블록. keep은 이미지처럼 그대로 두는 것이고 text가 그 이름이다 */
export interface RewriteBlock extends Omit<DraftBlock, 'kind'> {
  kind: (typeof TEXT_KINDS)[number] | 'keep'
}
export interface BlocksAnswer {
  blocks: RewriteBlock[]
}
export const BLOCKS_SCHEMA = object({
  blocks: list(
    object(
      {
        kind: {
          type: 'string',
          enum: [...TEXT_KINDS, 'keep'],
          description: `${TEXT_KIND_NAMES}, keep 그대로 두는 이미지나 영상의 자리`
        },
        text: text(`${BODY} keep은 받은 이름을 그대로 적는다. table은 빈 글`),
        rows: ROWS
      },
      ['rows']
    )
  )
})
export interface PhraseAnswer {
  text: string
}
export const PHRASE_SCHEMA = object({ text: text('고쳐 쓴 말. 강조할 구절은 **로 감싼다. 줄을 바꾸지 않는다') })
