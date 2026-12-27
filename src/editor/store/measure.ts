/** 글자가 화면에서 실제로 차지하는 크기 */
import { useSyncExternalStore } from 'react'
import type { Measure, Rect } from '../model/types'
import { notify, subscribe } from './state'

const TOLERANCE = 0.3
const sizes = new Map<string, Rect>()
let tick = 0

export const measure: Measure = id => sizes.get(id)
export function setMeasure(id: string, next: Rect) {
  const old = sizes.get(id)
  if (old && (['x', 'y', 'w', 'h'] as const).every(k => Math.abs(old[k] - next[k]) < TOLERANCE)) return
  sizes.set(id, next)
  tick++
  queueMicrotask(notify)
}
/** 측정값이 바뀔 때마다 다시 그린다 */
export const useMeasureTick = () => useSyncExternalStore(subscribe, () => tick)
