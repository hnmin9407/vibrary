/** 레이어를 끌어 앞뒤 순서나 카드 순서를 바꾼다. 같은 묶음 안에서만 옮긴다 */
import { useState, type DragEvent } from 'react'
import { elOf, groupOf, type Unit } from '../../model/groups'
import type { Slide } from '../../model/types'
import { get, slide } from '../../store'
import { movable, moveItem, placeBeside, unitLocked } from '../../actions'

/** 줄의 위쪽에 놓으면 above, 아래쪽에 놓으면 below */
type Side = 'above' | 'below'
interface Over {
  unit: Unit
  side: Side
}

const parentOf = (s: Slide, u: Unit) => (elOf(s, u) ?? groupOf(s, u))?.gid ?? null

function drop(unit: Unit, over: Over) {
  const s = slide()
  const list = groupOf(s, parentOf(s, unit) ?? '')?.list
  if (list) {
    const [from, target] = [unit, over.unit].map(u => list.items.indexOf(u))
    const to = target + (over.side === 'below' ? 1 : 0)
    return moveItem(unit, to - from - (to > from ? 1 : 0))
  }
  const { sel } = get()
  const together = sel.includes(unit) ? sel.filter(u => parentOf(s, u) === parentOf(s, unit)) : [unit]
  placeBeside(movable(s, together), over.unit, over.side === 'above' ? 'front' : 'back')
}

export function useLayerDrag() {
  const [dragged, setDragged] = useState<Unit | null>(null)
  const [over, setOver] = useState<Over | null>(null)
  const end = () => {
    setDragged(null)
    setOver(null)
  }
  const handlers = (u: Unit) => ({
    draggable: !unitLocked(slide(), u),
    onDragStart: (e: DragEvent) => {
      e.stopPropagation()
      e.dataTransfer.effectAllowed = 'move'
      setDragged(u)
    },
    onDragEnd: end,
    onDragOver: (e: DragEvent) => {
      const s = slide()
      if (!dragged || dragged === u || parentOf(s, dragged) !== parentOf(s, u)) return
      e.preventDefault()
      e.stopPropagation()
      const { top, height } = e.currentTarget.getBoundingClientRect()
      const side = e.clientY < top + height / 2 ? 'above' : 'below'
      if (over?.unit !== u || over.side !== side) setOver({ unit: u, side })
    },
    onDrop: (e: DragEvent) => {
      if (!dragged || over?.unit !== u) return
      e.preventDefault()
      e.stopPropagation()
      drop(dragged, over)
      end()
    }
  })
  return { over, handlers }
}
