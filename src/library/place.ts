/** 지금 열린 곳. 주소에 적어 두어 새로 고쳐도 그대로이고, 뒤로 가기로 돌아온다 */
import { useSyncExternalStore } from 'react'
import type { Part } from '../storage/records'

export interface WorkPlace {
  at: 'work'
  id: string
  part: Part
}
export type Place = { at: 'library' } | { at: 'client' } | { at: 'settings' } | WorkPlace

const read = (hash: string): Place => {
  if (hash === '#/settings') return { at: 'settings' }
  if (hash === '#/client') return { at: 'client' }
  const [, id, part] = /^#\/work\/(\w+)(\/manuscript)?$/.exec(hash) ?? []
  if (id) return { at: 'work', id, part: part ? 'manuscript' : 'doc' }
  return { at: 'library' }
}
const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}
const workHash = (id: string, part: Part) => `#/work/${id}${part === 'manuscript' ? '/manuscript' : ''}`

export const goLibrary = () => {
  location.hash = '#/'
}
export const goWork = (id: string, part: Part) => {
  location.hash = workHash(id, part)
}
/** 열린 작업 안에서 옮긴다. 뒤로 가면 작업을 열기 전으로 돌아간다 */
export const switchPart = (id: string, part: Part) => location.replace(workHash(id, part))
/** 보고 있는 거래처의 설정 */
export const goClient = () => {
  location.hash = '#/client'
}
export const goSettings = () => {
  location.hash = '#/settings'
}
export function usePlace(): Place {
  return read(useSyncExternalStore(subscribe, () => location.hash))
}
