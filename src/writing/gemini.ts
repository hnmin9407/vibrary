/** Gemini에 글과 그림을 부탁한다 */
import { IMAGE_SIZE } from '../imaging/config'
import { AiProblem, problemOf, splitPicture, unreached, type Request, type Sender } from './provider'

const URL = 'https://generativelanguage.googleapis.com/v1beta'
/** 맞지 않는 인증키도 400으로 답한다 */
const BAD_KEY = 'API_KEY_INVALID'

interface Part {
  type: string
  text?: string
  /** 그림(base64) */
  data?: string
}
interface Answer {
  steps?: { type: string; content?: Part[] }[]
}
/** 인증키는 헤더로만 보낸다 */
async function send(path: string, { key, model }: Sender, init: RequestInit = {}) {
  const headers = { 'content-type': 'application/json', 'x-goog-api-key': key }
  const response = await fetch(`${URL}/${path}`, { ...init, headers }).catch(e => {
    if (init.signal?.aborted) throw e
    throw unreached('gemini')
  })
  if (response.ok) return response
  const badKey = (await response.text()).includes(BAD_KEY)
  throw problemOf('gemini', badKey ? 401 : response.status, model)
}
/** 글을 만들지 않고 모델의 정보만 읽는다 */
export const check = (sender: Sender) => send(`models/${sender.model}`, sender)

function inputOf(text: string, picture?: string) {
  if (!picture) return text
  const { type, data } = splitPicture(picture)
  return [
    { type: 'text', text },
    { type: 'image', mime_type: type, data }
  ]
}
/** 답을 이루는 조각들. 보낸 것과 답을 Gemini에 남기지 않는다 */
async function ask(sender: Sender, body: object, signal: AbortSignal) {
  const response = await send('interactions', sender, {
    method: 'POST',
    signal,
    body: JSON.stringify({ model: sender.model, ...body, store: false })
  })
  const { steps = [] } = (await response.json()) as Answer
  return steps.filter(({ type }) => type === 'model_output').flatMap(({ content = [] }) => content)
}
/** 정해 둔 모양의 글(JSON) */
export async function write({ system, input, picture, schema }: Request, sender: Sender, signal: AbortSignal) {
  const format = { type: 'text', mime_type: 'application/json', schema }
  const body = { input: inputOf(input, picture), system_instruction: system, response_format: format }
  const parts = await ask(sender, body, signal)
  return parts.map(({ text = '' }) => text).join('')
}
export interface Drawing {
  input: string
  /** 고칠 그림. 없으면 새로 그린다 */
  picture?: string
  /** '4:3'처럼 적는다. 고칠 때는 적지 않아 앞의 그림을 따르게 한다 */
  ratio?: string
}
/** 그림 하나를 그리거나 고친다 */
export async function draw({ input, picture, ratio }: Drawing, sender: Sender, signal: AbortSignal) {
  const format = { type: 'image', mime_type: 'image/jpeg', aspect_ratio: ratio, image_size: IMAGE_SIZE }
  const parts = await ask(sender, { input: inputOf(input, picture), response_format: format }, signal)
  const data = parts.find(({ type }) => type === 'image')?.data
  if (!data) throw new AiProblem('Gemini가 그림을 만들지 않음')
  return `data:image/jpeg;base64,${data}`
}
