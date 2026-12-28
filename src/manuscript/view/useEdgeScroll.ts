/** 블록을 끄는 동안 위아래 끝에 가까워지면 저절로 넘긴다 */
import { useEffect, type RefObject } from 'react'
import { edgeStep } from '../../library/view/followDrag'

export function useEdgeScroll(area: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = area.current!
    const controller = new AbortController()
    const { signal } = controller
    let y: number | null = null
    let frame = 0
    const scroll = () => {
      if (y == null) return
      box.scrollTop += edgeStep(box, y)
      frame = requestAnimationFrame(scroll)
    }
    const stop = () => {
      y = null
      cancelAnimationFrame(frame)
    }
    const follow = (e: DragEvent) => {
      const started = y != null
      y = e.clientY
      if (!started) scroll()
    }
    // 끝을 조금 벗어나도 이어지게 화면 전체에서 듣는다
    window.addEventListener('dragover', follow, { signal })
    window.addEventListener('dragend', stop, { signal })
    window.addEventListener('drop', stop, { signal, capture: true })
    return () => {
      stop()
      controller.abort()
    }
  }, [area])
}
