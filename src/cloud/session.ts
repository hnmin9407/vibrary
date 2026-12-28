/** 로그인한 계정과, 서버와 잇고 있는지 */
import { useSyncExternalStore } from 'react'
import { toast } from '../editor/store'
import { pullWorks } from '../library/store'
import { readMember, writeMember } from '../storage/member'
import { connect, forget } from '../storage/sync'
import { HAS_CLOUD } from './config'

interface Session {
  /** local: 서버 없이 이 PC에만 저장함 */
  at: 'checking' | 'out' | 'in' | 'local'
  email?: string
  /** 로그인하지 못한 까닭 */
  problem?: string
  /** 서버에 올리거나 받지 못하고 있음 */
  failing?: boolean
}
let session: Session = { at: HAS_CLOUD ? 'checking' : 'local' }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function set(next: Session) {
  session = next
  for (const listener of listeners) listener()
}
export const useSession = () => useSyncExternalStore(subscribe, () => session)

const load = () => import('./firebase')
let uid = ''
let flush: () => Promise<boolean> = async () => true

/** 로그인한 계정이 바뀔 때마다 확인한다 */
export async function watchSession() {
  if (!HAS_CLOUD) return
  const { isMember, logout, watchUser } = await load()
  watchUser(async user => {
    if (!user) return set({ at: 'out', problem: session.problem })
    // 인터넷이 끊겨 있으면 전에 확인한 계정인지만 본다
    const allowed = await isMember(user).catch(async () => (await readMember()) === user.uid)
    if (!allowed) {
      set({ at: 'checking', problem: '쓸 수 없는 계정' })
      return logout()
    }
    // 다른 계정의 보관함이 이 계정에 올라가지 않게 한다
    const last = await readMember()
    if (last && last !== user.uid) await forget()
    await writeMember(user.uid)
    uid = user.uid
    set({ at: 'in', email: user.email! })
  })
}
export async function signIn() {
  const { login } = await load()
  try {
    set({ at: 'out' })
    await login()
  } catch (e) {
    const closed = /popup-closed|cancelled-popup/.test(String((e as { code?: string }).code))
    if (!closed) set({ at: 'out', problem: '로그인하지 못함' })
  }
}
/** 보관함을 열기 전에 서버와 잇는다 */
export async function join() {
  if (session.at !== 'in') return
  const { cloudOf } = await load()
  const joined = await connect(cloudOf(uid), {
    pulled: works => void pullWorks(works),
    failing: failing => {
      if (session.at === 'in' && !!session.failing !== failing) set({ ...session, failing })
    }
  })
  flush = joined.flush
}
/** 남은 것을 모두 올린 뒤 이 PC의 보관함을 비운다. 올리지 못했으면 로그아웃하지 않는다 */
export async function signOut() {
  try {
    if (!(await flush())) throw new Error('unsent')
    const { logout } = await load()
    await logout()
    await forget()
    location.reload()
  } catch {
    toast('서버에 저장하지 못해 로그아웃하지 않음')
  }
}
