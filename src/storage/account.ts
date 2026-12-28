/** AI의 인증키와 일마다의 모델. 이 PC에만 있고 백업 파일에는 들어가지 않는다 */
import { ask, transact } from './db'

export type Provider = 'gemini' | 'claude'
export interface Access {
  key: string
  /** 이 인증키로 연결되는 것을 확인했는지. 확인한 곳의 모델만 고를 수 있다 */
  on: boolean
}
/** AI에 부탁하는 일. shots는 이미지의 구성, picture는 그림 */
export type Task = 'plans' | 'draft' | 'shots' | 'picture'
export interface Account {
  access: Record<Provider, Access>
  models: Record<Task, string>
}
/** 모델 하나로 모든 글을 쓰던 때의 것 */
interface OneModel {
  key: string
  model: string
}
/** Gemini만 쓰던 때의 것 */
interface OnlyGemini {
  key: string
  models: Partial<Account['models']>
}
interface SavedAccount {
  access: Partial<Account['access']>
  models: Partial<Account['models']>
}
type Saved = SavedAccount | OnlyGemini | OneModel

function upgrade(saved: Saved): SavedAccount {
  if ('access' in saved) return saved
  const access = { gemini: { key: saved.key, on: !!saved.key } }
  if ('models' in saved) return { access, models: saved.models }
  const { model } = saved
  return { access, models: { plans: model, draft: model, shots: model } }
}
const NAME = 'gemini'
export async function readAccount() {
  const saved = await transact(['kv'], 'readonly', ({ kv }) => ask<Saved | undefined>(kv.get(NAME)))
  return saved && upgrade(saved)
}
export const writeAccount = (account: Account) => transact(['kv'], 'readwrite', ({ kv }) => ask(kv.put(account, NAME)))
