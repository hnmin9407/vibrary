/** 카테고리의 접힘. 패널마다 기억해, 다른 요소를 골라도 여닫은 그대로 있다 */
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'

/** 카테고리가 놓인 곳의 이름. 카테고리 안에서는 그 카테고리까지 이어 붙인다 */
export const PanelContext = createContext('left')

/** 직접 여닫은 카테고리가 열려 있는지 */
const chosen = new Map<string, boolean>()
/** 지금 화면에 있는 것과, 처음에 열려 있는지 */
const shown = new Map<string, boolean>()
const listeners = new Set<() => void>()
const isOpen = (name: string) => chosen.get(name) ?? shown.get(name)!

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function change(edit: () => void) {
  edit()
  for (const listener of listeners) listener()
}
const setOpen = (names: string[], open: boolean) => change(() => names.forEach(name => chosen.set(name, open)))

/** 펼친 것을 모두 처음 모습으로 되돌린다 */
export const refold = () => change(() => [...chosen].forEach(([name, open]) => open && chosen.delete(name)))

/** 카테고리 하나. first: 처음에 열려 있는지 */
export function useFold(title: string, first: boolean) {
  const place = useContext(PanelContext)
  const name = `${place} ${title}`
  const open = useSyncExternalStore(subscribe, () => chosen.get(name) ?? first)
  useEffect(() => {
    change(() => shown.set(name, first))
    return () => change(() => shown.delete(name))
  }, [name, first])
  return { open, toggle: () => setOpen([name], !open), inside: `${place}/${title}` }
}
/** 패널에 보이는 모든 카테고리. 그 안에서 여닫는 칸은 세지 않고, 하나라도 열려 있으면 열린 것으로 본다 */
export function useFoldAll() {
  const panel = useContext(PanelContext)
  const names = () => [...shown.keys()].filter(name => name.startsWith(`${panel} `))
  const open = useSyncExternalStore(subscribe, () => names().some(isOpen))
  return { open, toggle: () => setOpen(names(), !open) }
}
