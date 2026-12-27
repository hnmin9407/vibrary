/** 하나만 남기고 화면을 어둡게 한다 */
import { useLayoutEffect, useRef } from 'react'

export function Spotlight({ on }: { on: HTMLElement }) {
  const hole = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const { left, top, width, height } = on.getBoundingClientRect()
    const { borderRadius } = getComputedStyle(on)
    Object.assign(hole.current!.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
      borderRadius
    })
  }, [on])
  return <div className="spotlight" ref={hole} />
}
