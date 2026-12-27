/** 카테고리 안의 칸들이 저마다의 되돌리기를 알리는 길 */
import { createContext, useContext, useEffect, useId } from 'react'
import type { Reset } from '../actions'

export interface Resets {
  runs: Map<string, Reset>
  /** 처음 값과 다른 칸인지 알린다 */
  mark: (id: string, changed: boolean) => void
}
export const SectionResets = createContext<Resets | null>(null)

/** 칸의 되돌리기를 카테고리에 맡긴다. 이미 처음 값이면 null */
export function useReset(reset: Reset) {
  const section = useContext(SectionResets)
  const id = useId()
  const changed = !!reset
  useEffect(() => {
    section?.runs.set(id, reset)
  })
  useEffect(() => () => void section?.runs.delete(id), [section, id])
  useEffect(() => {
    if (!changed) return
    section?.mark(id, true)
    return () => section?.mark(id, false)
  }, [section, id, changed])
}
/** 칸이 따로 없는 값의 되돌리기 */
export function ResetValue({ reset }: { reset: Reset }) {
  useReset(reset)
  return null
}
