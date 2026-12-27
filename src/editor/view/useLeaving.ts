import { useLayoutEffect, type RefObject } from 'react'

/** 사라질 때 마지막 모습을 그 자리에 잠깐 남겨 .leaving의 움직임을 보인다. 남긴 것은 누르거나 읽을 수 없다 */
export function useLeaving(box: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const node = box.current!
    return () => {
      const ghost = node.cloneNode(true) as HTMLElement
      ghost.classList.add('leaving')
      ghost.inert = true
      ghost.ariaHidden = 'true'
      ghost.addEventListener('animationend', () => ghost.remove())
      node.parentElement!.append(ghost)
      const scrolled = ghost.querySelectorAll('.scroll')
      node.querySelectorAll('.scroll').forEach((from, i) => (scrolled[i].scrollTop = from.scrollTop))
      ghost.scrollTop = node.scrollTop
    }
  }, [box])
}
