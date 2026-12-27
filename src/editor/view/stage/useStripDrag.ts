/** 슬라이드 목록을 끌면 옆으로 넘기고, 길게 누른 뒤 끌면 순서를 바꾼다 */
import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'
import SortableJs from 'sortablejs'
import { POINTER } from '../../config'
import { moveSlide } from '../../store'

interface Pan {
  x: number
  left: number
  moving: boolean
}

export function useStripDrag(list: RefObject<HTMLOListElement | null>) {
  const pan = useRef<Pan | null>(null)

  useEffect(() => {
    const sortable = SortableJs.create(list.current!, {
      delay: POINTER.holdMs,
      touchStartThreshold: POINTER.dragStart,
      animation: 150,
      direction: 'horizontal',
      forceFallback: true,
      filter: '.remove',
      preventOnFilter: false,
      chosenClass: 'held',
      ghostClass: 'gap',
      onChoose: () => (pan.current = null),
      // 화면의 줄은 이미 새 순서이므로 저장된 순서만 맞춘다
      onEnd: ({ item, newIndex }) => moveSlide(item.dataset.id!, newIndex!)
    })
    return () => sortable.destroy()
  }, [list])

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget
      const can = e.button === 0 && scrollWidth > clientWidth
      pan.current = can ? { x: e.clientX, left: scrollLeft, moving: false } : null
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const p = pan.current
      if (!p || !e.buttons) return
      const moved = e.clientX - p.x
      if (!p.moving) {
        if (Math.abs(moved) < POINTER.dragStart) return
        p.moving = true
        // 놓을 때 아래에 있는 슬라이드가 눌리지 않게 목록이 이어받는다
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      e.currentTarget.scrollLeft = p.left - moved
    }
  }
}
