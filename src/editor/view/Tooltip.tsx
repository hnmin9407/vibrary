/** `data-tip`이 있는 것을 가리키거나 키보드로 옮겨 가면 그 말을 보인다. 화면에 하나만 둔다 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { clamp } from '../model/geometry'

/** 단추와 툴팁 사이, 툴팁과 화면 가장자리 사이의 간격 */
const GAP = 6
const EDGE = 8

export function Tooltip() {
  const [on, setOn] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const tipOf = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-tip]') : null)
    const hide = () => setOn(null)
    // 누른 자리에 새로 생긴 단추는 가리킨 것이 아니다
    let pressed: PointerEvent | null = null
    const stayed = (e: PointerEvent) => pressed?.clientX === e.clientX && pressed.clientY === e.clientY
    document.addEventListener('pointerdown', e => (pressed = e), { signal, capture: true })
    document.addEventListener('pointerover', e => setOn(e.buttons || stayed(e) ? null : tipOf(e)), { signal })
    document.addEventListener('focusin', e => setOn(tipOf(e)?.matches(':focus-visible') ? tipOf(e) : null), { signal })
    for (const name of ['pointerdown', 'pointerleave', 'keydown', 'wheel', 'focusout'])
      document.addEventListener(name, hide, { signal, capture: true, passive: true })
    return () => controller.abort()
  }, [])
  return on && <Tip key={on.dataset.tip} of={on} text={on.dataset.tip!} />
}

interface TipProps {
  of: HTMLElement
  text: string
  /** 조심할 일. 기다리지 않고 바로, 눈에 띄는 색과 화살표로 보인다 */
  alert?: boolean
}
export function Tip({ of, text, alert }: TipProps) {
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ left: 0, top: 0, middle: 0, side: 'below' })
  useLayoutEffect(() => {
    const target = of.getBoundingClientRect()
    const { width, height } = box.current!.getBoundingClientRect()
    const above = target.top - GAP - height
    const below = target.bottom + GAP
    // 이름은 아래에, 조심할 일은 위에 보이고, 자리가 없으면 반대쪽에 보인다
    const up = alert ? above >= EDGE : below + height + EDGE > innerHeight
    const middle = target.left + target.width / 2
    const left = clamp(middle - width / 2, EDGE, innerWidth - width - EDGE)
    setPlace({ left, top: up ? above : below, middle: middle - left, side: up ? 'above' : 'below' })
  }, [of, alert])
  return (
    <div
      className="tip"
      role="tooltip"
      ref={box}
      style={{ left: place.left, top: place.top, '--middle': `${place.middle}px` } as CSSProperties}
      data-alert={alert}
      data-side={place.side}
    >
      {text}
    </div>
  )
}
