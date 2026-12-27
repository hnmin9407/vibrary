/** 자리의 폭. 슬라이드를 자리에 맞춰 줄여 그릴 때 쓴다 */
import { useEffect, useState, type RefObject } from 'react'

export function useWidth(box: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [box])
  return width
}
