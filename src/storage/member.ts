/** 마지막으로 확인한 계정. 인터넷이 끊겨도 열 수 있게 이 PC에 적어 둔다 */
import { ask, transact } from './db'

const NAME = 'member'
export const readMember = () => transact(['kv'], 'readonly', ({ kv }) => ask<string | undefined>(kv.get(NAME)))
export const writeMember = (uid: string) => transact(['kv'], 'readwrite', ({ kv }) => ask(kv.put(uid, NAME)))
