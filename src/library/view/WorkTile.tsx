import type { PointerEvent } from 'react'
import { ratioOf } from '../../editor/config'
import { titleOf, type Client, type Work } from '../store'
import { Cover } from './Cover'
import { DocumentArt } from './DocumentArt'
import { openLast } from './menus'
import { TileFace, type Picking } from './TileFace'

const DAY = new Intl.DateTimeFormat('ko', { month: 'long', day: 'numeric' })

interface WorkTileProps extends Picking {
  work: Work
  /** 여러 거래처를 함께 볼 때만 이름을 보인다 */
  client?: Client
  dragged: boolean
  pickUp: (e: PointerEvent<HTMLElement>) => void
}
export function WorkTile({ work, client, dragged, pickUp, ...picking }: WorkTileProps) {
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
        <span>{[client?.name, DAY.format(work.updatedAt)].filter(Boolean).join(' · ')}</span>
      </TileFace>
    </article>
  )
}
