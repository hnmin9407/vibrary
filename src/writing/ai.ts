/** 설정에서 고른 모델에 글과 그림을 부탁한다 */
import { loadAccount, modelFor, type Account, type Provider, type Task } from './account'
import * as claude from './claude'
import { modelsFor, providerOf, TASKS } from './config'
import * as gemini from './gemini'
import { AiProblem, nameOf, type Request } from './provider'

export { AiProblem, type Request } from './provider'

const WRITERS = { gemini, claude }

function senderOf({ access }: Account, model: string) {
  const by = providerOf(model)
  const { key } = access[by]
  if (!key) throw new AiProblem(`${nameOf(by)} 인증키가 비어 있음`)
  return { by, key, model }
}
const senderFor = async (task: Task, only?: Provider) => {
  const account = await loadAccount()
  return senderOf(account, modelFor(task, account, only))
}
/** 이 인증키로 연결되는지. 고른 모델이 있으면 그 모델들도 쓸 수 있는지 본다 */
export async function checkAccess(by: Provider, account: Account) {
  const chosen = TASKS.map(({ task }) => account.models[task]).filter(model => providerOf(model) === by)
  const models = chosen.length ? new Set(chosen) : [modelsFor('draft', by)[0].value]
  await Promise.all([...models].map(async model => WRITERS[by].check(senderOf(account, model))))
}
/** 정해 둔 모양의 답 */
export async function generate<T>(request: Request, signal: AbortSignal): Promise<T> {
  const sender = await senderFor(request.task, request.only)
  const answer = await WRITERS[sender.by].write(request, sender, signal)
  try {
    return JSON.parse(answer) as T
  } catch {
    throw new AiProblem(`${nameOf(sender.by)}의 답이 완전하지 않음`)
  }
}
/** 그림 하나를 그리거나 고친다 */
export const draw = async (drawing: gemini.Drawing, signal: AbortSignal) =>
  gemini.draw(drawing, await senderFor('picture', 'gemini'), signal)
