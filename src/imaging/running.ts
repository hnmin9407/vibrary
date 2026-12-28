/** 편집 화면에서 AI에 부탁하고 기다리는 것들. 사진 칸이나 슬라이드의 id마다 하나씩, 다른 탭에 다녀와도 이어진다 */
import { useSyncExternalStore } from 'react'
import { toast } from '../editor/store'
import { reason } from './job'

interface Running {
  since: number
  control: AbortController
}
let running: ReadonlyMap<string, Running> = new Map()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function set(id: string, next?: Running) {
  const all = new Map(running)
  if (next) all.set(id, next)
  else all.delete(id)
  running = all
  for (const listener of listeners) listener()
}
export const useAllRunning = () => useSyncExternalStore(subscribe, () => running)
export const useRunning = (id: string) => useSyncExternalStore(subscribe, () => running.get(id))
export function stopRunning(id: string) {
  running.get(id)?.control.abort()
  set(id)
}
/** 다 되면 true */
export async function run(id: string, work: (signal: AbortSignal) => Promise<boolean>) {
  const mine = { since: Date.now(), control: new AbortController() }
  const { signal } = mine.control
  set(id, mine)
  try {
    return await work(signal)
  } catch (e) {
    if (!signal.aborted) toast(reason(e))
    return false
  } finally {
    if (running.get(id) === mine) set(id)
  }
}
