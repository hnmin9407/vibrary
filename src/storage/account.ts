/** Gemini 인증키와 모델. 이 PC에만 있고 백업 파일에는 들어가지 않는다 */
import { ask, transact } from './db'

export interface Account {
  key: string
  model: string
}
const NAME = 'gemini'
export const readAccount = () => transact(['kv'], 'readonly', ({ kv }) => ask<Account | undefined>(kv.get(NAME)))
export const writeAccount = (account: Account) => transact(['kv'], 'readwrite', ({ kv }) => ask(kv.put(account, NAME)))
