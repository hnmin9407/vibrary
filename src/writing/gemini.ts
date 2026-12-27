/** Gemini에 글과 그림을 부탁한다 */
import { IMAGE_MODEL, IMAGE_SIZE } from '../imaging/config'
import { loadAccount, type Account } from './account'

const URL = 'https://generativelanguage.googleapis.com/v1beta'

/** 사용자에게 그대로 보일 수 있는 까닭 */
export class GeminiProblem extends Error {}

interface Part {
  type: string
  text?: string
  /** 그림(base64) */
  data?: string
}
interface Answer {
  steps?: { type: string; content?: Part[] }[]
}
function problemOf(status: number, body: string) {
  if (body.includes('API_KEY_INVALID') || status === 401) return '인증키가 맞지 않음'
  if (status === 403 || status === 404) return '이 인증키로 쓸 수 없는 모델'
  if (status === 429) return 'Gemini 사용 한도를 넘음'
  return status >= 500 ? 'Gemini가 응답하지 않음' : 'Gemini가 요청을 받지 않음'
}
/** 인증키는 헤더로만 보낸다 */
async function send(path: string, key: string, init: RequestInit = {}) {
  if (!key) throw new GeminiProblem('Gemini 인증키가 비어 있음')
  const headers = { 'content-type': 'application/json', 'x-goog-api-key': key }
  const response = await fetch(`${URL}/${path}`, { ...init, headers }).catch(e => {
    if (init.signal?.aborted) throw e
    throw new GeminiProblem('Gemini에 연결하지 못함')
  })
  if (!response.ok) throw new GeminiProblem(problemOf(response.status, await response.text()))
  return response
}
/** 이 인증키로 이 모델을 쓸 수 있는지. 글을 만들지 않고 모델의 정보만 읽는다 */
export const checkAccount = ({ key, model }: Account) => send(`models/${model}`, key)

export interface Request {
  /** 글을 쓰는 규칙 */
  system: string
  input: string
  /** 답의 모양(JSON Schema) */
  schema: object
}
/** 답을 이루는 조각들. 보낸 것과 답을 Gemini에 남기지 않는다 */
async function ask(body: object, key: string, signal: AbortSignal) {
  const response = await send('interactions', key, {
    method: 'POST',
    signal,
    body: JSON.stringify({ ...body, store: false })
  })
  const { steps = [] } = (await response.json()) as Answer
  return steps.filter(({ type }) => type === 'model_output').flatMap(({ content = [] }) => content)
}
/** 정해 둔 모양의 글 */
export async function generate<T>({ system, input, schema }: Request, signal: AbortSignal): Promise<T> {
  const { key, model } = await loadAccount()
  const format = { type: 'text', mime_type: 'application/json', schema }
  const parts = await ask({ model, input, system_instruction: system, response_format: format }, key, signal)
  try {
    return JSON.parse(parts.map(({ text = '' }) => text).join('')) as T
  } catch {
    throw new GeminiProblem('Gemini의 답이 완전하지 않음')
  }
}
/** 그림 하나. ratio는 '4:3'처럼 적는다 */
export async function draw(input: string, ratio: string, signal: AbortSignal) {
  const { key } = await loadAccount()
  const format = { type: 'image', mime_type: 'image/jpeg', aspect_ratio: ratio, image_size: IMAGE_SIZE }
  const parts = await ask({ model: IMAGE_MODEL, input, response_format: format }, key, signal)
  const data = parts.find(({ type }) => type === 'image')?.data
  if (!data) throw new GeminiProblem('Gemini가 그림을 만들지 않음')
  return `data:image/jpeg;base64,${data}`
}
