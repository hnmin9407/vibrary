import { useRef } from 'react'
import { X } from 'lucide-react'
import { removeSlide } from '../../store'
import { useAgain } from '../useAgain'

/** 썸네일의 X. 슬라이드를 옮겨 다니다 잘못 눌러도 지워지지 않게 한 번 더 눌러야 한다 */
export function RemoveSlide({ id, name }: { id: string; name: string }) {
  const button = useRef<HTMLButtonElement>(null)
  /** 지운 단추에 있던 초점은 옆 슬라이드로 옮긴다 */
  const remove = () => {
    const item = button.current!.closest('li')!
    const beside = item.nextElementSibling ?? item.previousElementSibling
    beside?.querySelector<HTMLElement>('.th')?.focus()
    removeSlide(id)
  }
  const { pressed, tip, handlers } = useAgain(remove)
  return (
    <>
      <button
        className="remove hit"
        ref={button}
        aria-label={`${name} 지우기`}
        data-tip={pressed ? undefined : '지우기'}
        data-pressed={pressed}
        {...handlers}
      >
        <X size={13} />
      </button>
      {tip}
    </>
  )
}
