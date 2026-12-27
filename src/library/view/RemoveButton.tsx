import { Trash2 } from 'lucide-react'
import { useAgain } from '../../editor/view/useAgain'

/** 한 번 더 눌러야 지우는 단추 */
interface RemoveButtonProps {
  label: string
  /** 한 번 눌렀을 때 보이는 말. 없으면 기본 말 */
  again?: string
  remove: () => void
}
export function RemoveButton({ label, again, remove }: RemoveButtonProps) {
  const { pressed, tip, handlers } = useAgain(remove, again)
  return (
    <>
      <button type="button" className="ib" aria-label={label} data-tip={pressed ? undefined : label} {...handlers}>
        <Trash2 size={17} />
      </button>
      {tip}
    </>
  )
}
