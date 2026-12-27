/** 편집 화면에서 지금 열려 있는 작업과 그 거래처 */
import { createContext, useContext } from 'react'
import { usePlace } from './place'
import { useLibrary, workOf } from './store'

export { toggleFavorite } from './store'

/** 주소에 적힌 작업. 지운 작업이면 없는 것으로 본다 */
export function useOpenedPlace() {
  const place = usePlace()
  return place.at === 'work' && workOf(place.id) ? place : undefined
}

/** 열려 있는 작업의 id */
export const OpenWork = createContext('')

export function useOpenWork() {
  const id = useContext(OpenWork)
  return useLibrary(s => s.works.find(w => w.id === id))!
}
export function useOpenClient() {
  const { clientId } = useOpenWork()
  return useLibrary(s => s.clients.find(c => c.id === clientId))!
}
