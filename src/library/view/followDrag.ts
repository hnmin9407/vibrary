/** 누른 채 움직이는 동안 마우스를 따라간다. 목록의 위아래 끝에서는 저절로 넘긴다 */
import type { PointerEvent as ReactPointerEvent } from 'react'

/** 이만큼 움직여야 끌기로 본다 */
const START = 6
/** 목록의 위아래 끝에서 이만큼 안에 있으면 저절로 넘긴다 */
const EDGE = 72
const SCROLL_STEP = 14

interface At {
  x: number
  y: number
}
interface Follower {
  move: (at: At) => void
  /** 놓으면 true, 그만두면 false */
  end: (drop: boolean) => void
}
/** 끌고 나서 놓을 때 생기는 누르기는 무시한다 */
function ignoreClick() {
  const stop = (e: Event) => e.stopPropagation()
  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, true))
}

/** 끝에 가까우면 넘길 만큼. 아니면 0 */
export function edgeStep(list: HTMLElement, y: number) {
  const { top, bottom } = list.getBoundingClientRect()
  return y < top + EDGE ? -SCROLL_STEP : y > bottom - EDGE ? SCROLL_STEP : 0
}

export function followDrag(down: ReactPointerEvent, list: HTMLElement, start: () => Follower) {
  const { clientX: x, clientY: y } = down
  const at = { x, y }
  const listening = new AbortController()
  let follower: Follower | undefined
  let frame = 0

  const scroll = () => {
    const by = at.x < list.getBoundingClientRect().left ? 0 : edgeStep(list, at.y)
    if (by) {
      list.scrollTop += by
      follower!.move(at)
    }
    frame = requestAnimationFrame(scroll)
  }
  const finish = (drop: boolean) => {
    listening.abort()
    cancelAnimationFrame(frame)
    if (!follower) return
    ignoreClick()
    follower.end(drop)
  }
  const onMove = (e: PointerEvent) => {
    Object.assign(at, { x: e.clientX, y: e.clientY })
    if (!follower) {
      if (Math.hypot(at.x - x, at.y - y) < START) return
      follower = start()
      scroll()
    }
    follower.move(at)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.stopImmediatePropagation()
    finish(false)
  }
  const { signal } = listening
  window.addEventListener('pointermove', onMove, { signal })
  window.addEventListener('pointerup', () => finish(true), { signal })
  window.addEventListener('pointercancel', () => finish(false), { signal })
  window.addEventListener('blur', () => finish(false), { signal })
  window.addEventListener('keydown', onKey, { signal, capture: true })
}
