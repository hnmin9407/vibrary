/** 탐색기처럼 여러 개를 고른다. 고를 수 있는 것은 data-item에 id를 적고, 순서는 화면에 놓인 차례를 따른다 */
import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { intersects } from '../../editor/model/geometry'
import type { Rect } from '../../editor/model/types'
import { followDrag } from './followDrag'

/** 함께 누른 키 */
export interface Keys {
  ctrlKey: boolean
  shiftKey: boolean
}
type Picks = ReadonlySet<string>
const NONE: Picks = new Set()

const itemsIn = (shelf: HTMLElement) => [...shelf.querySelectorAll<HTMLElement>('[data-item]')]
const idOf = (item: HTMLElement) => item.dataset.item!
const boxOf = (item: HTMLElement): Rect => {
  const { x, y, width: w, height: h } = item.getBoundingClientRect()
  return { x, y, w, h }
}

/** place가 바뀌면 고른 것을 푼다 */
export function usePicks(shelf: RefObject<HTMLElement | null>, place: string) {
  const [picks, setPicks] = useState(NONE)
  const [seen, setSeen] = useState(place)
  /** 빈 곳에서 끌어 그린 사각형. 목록 안의 자리로 적는다 */
  const [area, setArea] = useState<Rect | null>(null)
  /** Shift로 고를 때 시작하는 것 */
  const anchor = useRef('')
  if (seen !== place) {
    setSeen(place)
    setPicks(NONE)
  }
  const order = () => itemsIn(shelf.current!).map(idOf)

  const pick = (id: string, { ctrlKey, shiftKey }: Keys) => {
    if (shiftKey) {
      const ids = order()
      const from = Math.max(0, ids.indexOf(anchor.current))
      const to = ids.indexOf(id)
      const between = ids.slice(Math.min(from, to), Math.max(from, to) + 1)
      return setPicks(new Set([...(ctrlKey ? picks : NONE), ...between]))
    }
    anchor.current = id
    setPicks(ctrlKey ? picks.symmetricDifference(new Set([id])) : new Set([id]))
  }
  const pickOnly = (ids: string[]) => setPicks(new Set(ids))

  const sweep = (down: PointerEvent<HTMLElement>) => {
    const list = shelf.current!
    const { left, top } = list.getBoundingClientRect()
    const onScrollBar = down.clientX > left + list.clientWidth
    if (down.button !== 0 || onScrollBar || (down.target as Element).closest('[data-item], header')) return
    const { ctrlKey, shiftKey } = down
    const kept = ctrlKey || shiftKey ? picks : NONE
    setPicks(kept)
    const inList = (x: number, y: number) => ({
      x: Math.min(Math.max(x - left, 0), list.clientWidth) + list.scrollLeft,
      y: Math.min(Math.max(y - top, 0), list.clientHeight) + list.scrollTop
    })
    const from = inList(down.clientX, down.clientY)
    followDrag(down, list, () => ({
      move: at => {
        const to = inList(at.x, at.y)
        const box = {
          x: Math.min(from.x, to.x),
          y: Math.min(from.y, to.y),
          w: Math.abs(from.x - to.x),
          h: Math.abs(from.y - to.y)
        }
        const onScreen = { ...box, x: box.x + left - list.scrollLeft, y: box.y + top - list.scrollTop }
        const hit = new Set(itemsIn(list).flatMap(o => (intersects(boxOf(o), onScreen) ? idOf(o) : [])))
        setArea(box)
        setPicks(ctrlKey ? kept.symmetricDifference(hit) : kept.union(hit))
      },
      end: drop => {
        setArea(null)
        if (!drop) setPicks(kept)
      }
    }))
  }
  return { picks, area, pick, pickOnly, sweep }
}
