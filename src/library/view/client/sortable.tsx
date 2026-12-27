/** 줄을 끌거나 화살표 글쇠로 차례를 바꾼다 */
import { useEffect, useEffectEvent, type RefObject } from 'react'
import { GripVertical } from 'lucide-react'
import SortableJs from 'sortablejs'

const SHIFTS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 }

export function useSortable(list: RefObject<HTMLElement | null>, move: (from: number, to: number) => void) {
  const onMove = useEffectEvent(move)
  useEffect(() => {
    const box = list.current!
    const sortable = SortableJs.create(box, {
      handle: '[data-grip]',
      animation: 150,
      direction: 'vertical',
      forceFallback: true,
      ghostClass: 'gap',
      onEnd: ({ item, oldIndex, newIndex }) => {
        if (oldIndex === newIndex) return
        // 줄의 순서는 값을 따라 다시 그려지므로 끌기 전으로 돌려놓는다
        const rows = [...box.children].filter(row => row !== item)
        box.insertBefore(item, rows[oldIndex!] ?? null)
        onMove(oldIndex!, newIndex!)
      }
    })
    return () => sortable.destroy()
  }, [list])
}
export const Grip = ({ name, move }: { name: string; move: (by: number) => void }) => (
  <button
    type="button"
    className="ib"
    aria-label={`${name} 순서 바꾸기`}
    data-tip="순서 바꾸기"
    data-grip
    onKeyDown={e => {
      const by = SHIFTS[e.key]
      if (!by) return
      e.preventDefault()
      move(by)
    }}
  >
    <GripVertical size={16} />
  </button>
)
