/** 지금 쓰는 AI의 인증키와 모델 */
import { useEffect, useSyncExternalStore } from 'react'
import { createDrafts } from '../drafts'
import { readAccount, writeAccount, type Access, type Account, type Provider, type Task } from '../storage/account'
import { DEFAULT_MODELS, modelsFor, PROVIDERS, providerOf } from './config'

export type { Account, Provider, Task } from '../storage/account'

const NO_ACCESS: Access = { key: '', on: false }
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
    const { access, models } = (await readAccount()) ?? {}
    set({
      access: { gemini: NO_ACCESS, claude: NO_ACCESS, ...access },
      models: { ...DEFAULT_MODELS, ...models }
    })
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

/** 이 일에 고를 수 있는 모델. 연결을 확인한 곳의 것만 */
export const choicesFor = (task: Task, { access }: Account) =>
  PROVIDERS.filter(({ id }) => access[id].on)
    .map(({ id, name }) => ({ name, options: modelsFor(task, id) }))
    .filter(({ options }) => options.length)
/** 이 일에 쓸 모델. 고른 모델의 연결이 없으면 연결된 곳의 첫째 모델. only를 주면 그곳의 모델만 쓴다 */
export function modelFor(task: Task, account: Account, only?: Provider) {
  const chosen = account.models[task]
  const by = providerOf(chosen)
  if (only) return by === only ? chosen : modelsFor(task, only)[0].value
  return account.access[by].on ? chosen : (choicesFor(task, account)[0]?.options[0].value ?? chosen)
}

/** 설정에서 고쳤지만 아직 저장하지 않은 것. 하나뿐이다 */
const drafts = createDrafts<Account>()
const ONLY = 'account'
const accessNow = () => drafts.get(ONLY)?.access ?? account!.access
const editAccess = (by: Provider, access: Access) => drafts.edit(ONLY, { access: { ...accessNow(), [by]: access } })
export const accountDraft = {
  use: () => drafts.useDraft(ONLY),
  edit: (patch: Partial<Account>) => drafts.edit(ONLY, patch),
  setKey: (by: Provider, key: string) => editAccess(by, { key, on: false }),
  /** 확인하는 동안 인증키를 고쳤으면 그대로 둔다 */
  confirm(by: Provider, key: string) {
    const now = accessNow()[by]
    if (now.key === key && !now.on) editAccess(by, { key, on: true })
  },
  save: () => drafts.save(ONLY, editAccount)
}
