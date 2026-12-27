/** 작업을 끌어 폴더에 넣거나 거래처로 꺼낸다. 받는 자리는 data-spot에 폴더나 거래처의 id를 적는다 */
import { useState, type PointerEvent, type RefObject } from 'react'
import { library, moveWork, type Work } from '../store'
import { liftCard } from './dragCard'
import { followDrag } from './followDrag'

const NONE: string[] = []

/** 받을 수 있는 자리면 옮기는 동작 */
function moverTo(works: Work[], spot: string) {
  const folder = library().folders.find(f => f.id === spot)
  const owner = folder?.clientId ?? spot
  const moving = works.filter(w => w.folderId !== folder?.id)
  if (!moving.length || works.some(w => w.clientId !== owner)) return
  return () => Promise.all(moving.map(w => moveWork(w.id, folder?.id)))
}

export function useWorkDrag(shelf: RefObject<HTMLElement | null>) {
  /** 끌고 있는 작업의 id */
  const [dragged, setDragged] = useState(NONE)
  /** 지금 가리키는 받을 수 있는 자리 */
  const [over, setOver] = useState<string | null>(null)

  /** 누른 작업을 움직이면 lift가 알려 주는 작업을 모두 끈다 */
  const pickUp = (down: PointerEvent<HTMLElement>, lift: () => Work[]) => {
    if (down.button !== 0) return
    const source = down.currentTarget.querySelector<HTMLElement>('.mat')!
    const { clientX: x, clientY: y } = down
    followDrag(down, shelf.current!, () => {
      const works = lift()
      const card = liftCard(source, x, y, works.length)
      let target: HTMLElement | null = null
      document.documentElement.dataset.dragging = ''
      setDragged(works.map(w => w.id))
      return {
        move: at => {
          card.move(at.x, at.y)
          const spot = document.elementFromPoint(at.x, at.y)?.closest<HTMLElement>('[data-spot]')
          target = spot && moverTo(works, spot.dataset.spot!) ? spot : null
          card.over(!!target)
          setOver(target?.dataset.spot ?? null)
        },
        end: async drop => {
          delete document.documentElement.dataset.dragging
          setOver(null)
          if (drop && target) {
            const entering = card.enter(target)
            await moverTo(works, target.dataset.spot!)!()
            await entering
          } else await card.goHome()
          setDragged(NONE)
        }
      }
    })
  }
  return { dragged, over, pickUp }
}
