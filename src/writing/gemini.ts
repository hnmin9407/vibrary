/** Gemini에 글과 그림을 부탁한다 */
import { IMAGE_SIZE } from '../imaging/config'
import { loadAccount, type Account, type Task } from './account'
import { modelName } from './config'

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
function problemOf(status: number, body: string, model: string) {
  if (body.includes('API_KEY_INVALID') || status === 401) return '인증키가 맞지 않음'
  if (status === 403 || status === 404) return `쓸 수 없는 모델: ${modelName(model)}`
  if (status === 429) return 'Gemini 사용 한도를 넘음'
  return status >= 500 ? 'Gemini가 응답하지 않음' : 'Gemini가 요청을 받지 않음'
}
interface Sender {
  key: string
  model: string
}
/** 인증키는 헤더로만 보낸다 */
async function send(path: string, { key, model }: Sender, init: RequestInit = {}) {
  if (!key) throw new GeminiProblem('Gemini 인증키가 비어 있음')
  const headers = { 'content-type': 'application/json', 'x-goog-api-key': key }
  const response = await fetch(`${URL}/${path}`, { ...init, headers }).catch(e => {
    if (init.signal?.aborted) throw e
    throw new GeminiProblem('Gemini에 연결하지 못함')
  })
  if (!response.ok) throw new GeminiProblem(problemOf(response.status, await response.text(), model))
  return response
}
/** 이 인증키로 고른 모델들을 쓸 수 있는지. 글을 만들지 않고 모델의 정보만 읽는다 */
export const checkAccount = ({ key, models }: Account) =>
  Promise.all([...new Set(Object.values(models))].map(model => send(`models/${model}`, { key, model })))

export interface Request {
  task: Task
  /** 글을 쓰는 규칙 */
  system: string
  input: string
  /** 함께 살펴볼 그림 */
  picture?: string
  /** 답의 모양(JSON Schema) */
  schema: object
}
/** data URL로 적힌 그림을 글과 함께 보낸다 */
function inputOf(text: string, picture?: string) {
  if (!picture) return text
  const [, mime_type, data] = /^data:([^;]+);base64,(.*)$/s.exec(picture)!
  return [
    { type: 'text', text },
    { type: 'image', mime_type, data }
  ]
}
/** 답을 이루는 조각들. 보낸 것과 답을 Gemini에 남기지 않는다 */
async function ask(task: Task, body: object, signal: AbortSignal) {
  const { key, models } = await loadAccount()
  const model = models[task]
  const response = await send(
    'interactions',
    { key, model },
    {
      method: 'POST',
      signal,
      body: JSON.stringify({ model, ...body, store: false })
    }
  )
  const { steps = [] } = (await response.json()) as Answer
  return steps.filter(({ type }) => type === 'model_output').flatMap(({ content = [] }) => content)
}
/** 정해 둔 모양의 글 */
export async function generate<T>(request: Request, signal: AbortSignal): Promise<T> {
  const { task, system, input, picture, schema } = request
  const format = { type: 'text', mime_type: 'application/json', schema }
  const parts = await ask(
    task,
    { input: inputOf(input, picture), system_instruction: system, response_format: format },
    signal
  )
  try {
    return JSON.parse(parts.map(({ text = '' }) => text).join('')) as T
  } catch {
    throw new GeminiProblem('Gemini의 답이 완전하지 않음')
  }
}
interface Drawing {
  input: string
  /** 고칠 그림. 없으면 새로 그린다 */
  picture?: string
  /** '4:3'처럼 적는다. 고칠 때는 적지 않아 앞의 그림을 따르게 한다 */
  ratio?: string
}
/** 그림 하나를 그리거나 고친다 */
export async function draw({ input, picture, ratio }: Drawing, signal: AbortSignal) {
  const format = { type: 'image', mime_type: 'image/jpeg', aspect_ratio: ratio, image_size: IMAGE_SIZE }
  const parts = await ask('picture', { input: inputOf(input, picture), response_format: format }, signal)
  const data = parts.find(({ type }) => type === 'image')?.data
  if (!data) throw new GeminiProblem('Gemini가 그림을 만들지 않음')
  return `data:image/jpeg;base64,${data}`
}
