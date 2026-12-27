/** 끄는 동안 마우스를 따라다니는 카드. 모습과 빠르기는 drag.css에 있다 */

/** 움직임이 모두 끝나기를 기다린다 */
const settled = (node: HTMLElement) =>
  Promise.allSettled(node.getAnimations({ subtree: true }).map(animation => animation.finished))

/** source를 본뜬 카드를 (x, y)에서 집어 든다. 여럿이면 수를 적는다 */
export function liftCard(source: HTMLElement, x: number, y: number, count: number) {
  const { left, top, width } = source.getBoundingClientRect()
  const card = document.createElement('div')
  card.className = 'drag-card'
  card.inert = true
  card.append(source.cloneNode(true))
  if (count > 1) card.dataset.count = `${count}`
  Object.assign(card.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    transformOrigin: `${x - left}px ${y - top}px`
  })
  document.body.append(card)

  const leave = async (state: 'home' | 'inside', translate: string) => {
    card.dataset.state = state
    card.style.translate = translate
    await settled(card)
    card.remove()
  }
  return {
    move: (toX: number, toY: number) => {
      card.style.translate = `${toX - x}px ${toY - y}px`
    },
    /** 받을 수 있는 자리 위에 있음 */
    over: (on: boolean) => {
      card.dataset.state = on ? 'over' : ''
    },
    /** 받은 자리의 가운데로 들어가며 사라진다 */
    enter: (target: HTMLElement) => {
      const box = target.getBoundingClientRect()
      return leave('inside', `${box.left + box.width / 2 - x}px ${box.top + box.height / 2 - y}px`)
    },
    /** 집었던 자리로 돌아간다 */
    goHome: () => {
      const now = source.getBoundingClientRect()
      return leave('home', `${now.left - left}px ${now.top - top}px`)
    }
  }
}
