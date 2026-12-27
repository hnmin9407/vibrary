/** Gemini 인증키와 일마다의 모델. 이 PC에만 있고 백업 파일에는 들어가지 않는다 */
import { ask, transact } from './db'

/** Gemini에 부탁하는 일. shots는 이미지의 구성, picture는 그림 */
export type Task = 'plans' | 'draft' | 'shots' | 'picture'
export interface Account {
  key: string
  models: Record<Task, string>
}
/** 모델 하나로 모든 글을 쓰던 때의 것 */
interface OldAccount {
  key: string
  model: string
}
interface SavedAccount {
  key: string
  models: Partial<Account['models']>
}
function upgrade(saved: SavedAccount | OldAccount): SavedAccount {
  if (!('model' in saved)) return saved
  const { key, model } = saved
  return { key, models: { plans: model, draft: model, shots: model } }
}
const NAME = 'gemini'
export async function readAccount() {
  const saved = await transact(['kv'], 'readonly', ({ kv }) => ask<SavedAccount | OldAccount | undefined>(kv.get(NAME)))
  return saved && upgrade(saved)
}
export const writeAccount = (account: Account) => transact(['kv'], 'readwrite', ({ kv }) => ask(kv.put(account, NAME)))
