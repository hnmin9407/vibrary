/** 앱 화면의 밝기. 이 PC에만 기억한다 */
import { useSyncExternalStore } from 'react'

type ScreenMode = 'light' | 'dark'
const KEY = 'screen-mode'

const stored = (): ScreenMode => (localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light')
/** 첫 화면을 그리기 전에 부른다 */
export const applyScreenMode = () => {
  document.documentElement.dataset.mode = stored()
}

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function change(next: ScreenMode) {
  localStorage.setItem(KEY, next)
  applyScreenMode()
  for (const listener of listeners) listener()
}
export const useScreenMode = () => [useSyncExternalStore(subscribe, stored), change] as const
