/** 지금 쓰는 Gemini 인증키와 모델 */
import { useEffect, useSyncExternalStore } from 'react'
import { createDrafts } from '../drafts'
import { readAccount, writeAccount, type Account } from '../storage/account'
import { DEFAULT_MODELS } from './config'

export type { Account, Task } from '../storage/account'

/** null: 아직 읽지 않음 */
let account: Account | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function set(next: Account) {
  account = next
  for (const listener of listeners) listener()
}
export async function loadAccount() {
  if (!account) {
    const { key = '', models } = (await readAccount()) ?? {}
    set({ key, models: { ...DEFAULT_MODELS, ...models } })
  }
  return account!
}
async function editAccount(patch: Partial<Account>) {
  const next = { ...(await loadAccount()), ...patch }
  set(next)
  await writeAccount(next)
}
export function useAccount() {
  useEffect(() => void loadAccount(), [])
  return useSyncExternalStore(subscribe, () => account)
}

/** 설정에서 고쳤지만 아직 저장하지 않은 것. 하나뿐이다 */
const drafts = createDrafts<Account>()
const ONLY = 'gemini'
export const accountDraft = {
  use: () => drafts.useDraft(ONLY),
  edit: (patch: Partial<Account>) => drafts.edit(ONLY, patch),
  save: () => drafts.save(ONLY, editAccount)
}
