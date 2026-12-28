/** 어느 AI에 부탁하든 같은 것: 부탁하는 모양과, 하지 못한 까닭 */
import type { Provider, Task } from '../storage/account'
import { modelName, PROVIDERS } from './config'

/** 사용자에게 그대로 보일 수 있는 까닭 */
export class AiProblem extends Error {}

export interface Request {
  task: Task
  /** 이 일을 할 수 있는 곳이 정해져 있을 때 */
  only?: Provider
  /** 글을 쓰는 규칙 */
  system: string
  input: string
  /** 함께 살펴볼 그림(data URL) */
  picture?: string
  /** 답의 모양(JSON Schema) */
  schema: object
}
export interface Sender {
  key: string
  model: string
}
export const nameOf = (by: Provider) => PROVIDERS.find(({ id }) => id === by)!.name

export function problemOf(by: Provider, status: number, model: string) {
  const name = nameOf(by)
  if (status === 401) return new AiProblem(`${name} 인증키가 맞지 않음`)
  if (status === 402) return new AiProblem(`${name} 결제를 확인해야 함`)
  if (status === 403 || status === 404) return new AiProblem(`쓸 수 없는 모델: ${modelName(model)}`)
  if (status === 429) return new AiProblem(`${name} 사용 한도를 넘음`)
  return new AiProblem(status >= 500 ? `${name}가 응답하지 않음` : `${name}가 요청을 받지 않음`)
}
export const unreached = (by: Provider) => new AiProblem(`${nameOf(by)}에 연결하지 못함`)

/** data URL로 적힌 그림의 형식과 내용 */
export function splitPicture(picture: string) {
  const [, type, data] = /^data:([^;]+);base64,(.*)$/s.exec(picture)!
  return { type, data }
}
