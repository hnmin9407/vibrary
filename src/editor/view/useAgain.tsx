/** 되돌릴 수 없는 일은 한 번 더 눌러야 된다. 단추를 벗어나면 처음부터 다시 누른다 */
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { Spotlight } from './Spotlight'
import { Tip } from './Tooltip'
import { useLeaving } from './useLeaving'

const AGAIN = '한 번 더 누르면 삭제됩니다'

/** text: 한 번 눌렀을 때 보이는 말 */
export function useAgain(run: () => void, text = AGAIN) {
  /** 한 번 누른 단추 */
  const [pressed, setPressed] = useState<HTMLElement | null>(null)
  const forget = () => setPressed(null)
  return {
    pressed: !!pressed,
    tip: pressed && createPortal(<Again button={pressed} text={text} />, document.body),
    handlers: {
      onClick: (e: MouseEvent<HTMLElement>) => {
        if (!pressed) setPressed(e.currentTarget)
        // 빠르게 두 번 누른 것은 한 번으로 본다
        else if (e.detail !== 2) run()
      },
      onPointerLeave: forget,
      onBlur: forget
    }
  }
}
/** 단추를 담은 것들의 움직임 */
const movingAround = (button: HTMLElement) =>
  document.getAnimations().filter(({ effect }) => {
    const target = effect instanceof KeyframeEffect ? effect.target : null
    return target !== button && target?.contains(button)
  })
function Again({ button, text }: { button: HTMLElement; text: string }) {
  const box = useRef<HTMLDivElement>(null)
  useLeaving(box)
  /** 메뉴가 다 펼쳐져 단추의 자리가 정해짐 */
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let live = true
    void Promise.allSettled(movingAround(button).map(animation => animation.finished)).then(() => {
      if (live) setSettled(true)
    })
    return () => {
      live = false
    }
  }, [button])
  return (
    <div className="again" ref={box}>
      {settled && (
        <>
          <Spotlight on={button} />
          <Tip of={button} text={text} alert />
        </>
      )}
    </div>
  )
}
