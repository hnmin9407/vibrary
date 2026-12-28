import type { PointerEvent } from 'react'
import { ratioOf } from '../../editor/config'
import { titleOf, type Work } from '../store'
import { Cover } from './Cover'
import { DocumentArt } from './DocumentArt'
import { openLast } from './menus'
import { TileFace, type Picking } from './TileFace'

const DAY = new Intl.DateTimeFormat('ko', { month: 'long', day: 'numeric' })

interface WorkTileProps extends Picking {
  work: Work
  dragged: boolean
  pickUp: (e: PointerEvent<HTMLElement>) => void
}
export function WorkTile({ work, dragged, pickUp, ...picking }: WorkTileProps) {
  const title = titleOf(work)
  return (
    <article className="work-tile" aria-label={title} data-item={work.id} data-dragged={dragged}>
      <TileFace {...picking} open={() => openLast(work)} onPointerDown={pickUp}>
        <span className="mat">
          {work.unstarted ? (
            <DocumentArt />
          ) : (
            <>
              <Cover doc={work.doc} />
              <em>{ratioOf(work.doc)}</em>
            </>
          )}
        </span>
        <b>{title}</b>
        <span>{DAY.format(work.updatedAt)}</span>
      </TileFace>
    </article>
  )
}
