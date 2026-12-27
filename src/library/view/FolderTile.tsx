import { openFolder, type Client, type Folder } from '../store'
import { FolderArt } from './FolderArt'
import { TileFace, type Picking } from './TileFace'

interface FolderTileProps extends Picking {
  folder: Folder
  /** 안에 든 작업의 수 */
  count: number
  /** 여러 거래처를 함께 볼 때만 이름을 보인다 */
  client?: Client
  /** 끌고 온 작업이 위에 있음 */
  over: boolean
}
export function FolderTile({ folder: { id, name }, count, client, over, ...picking }: FolderTileProps) {
  return (
    <article className="work-tile" aria-label={name} data-item={id} data-spot={id} data-over={over}>
      <TileFace {...picking} open={() => openFolder(id)}>
        <span className="folder-mat">
          <FolderArt filled={count > 0} />
        </span>
        <b>{name}</b>
        <span>{[client?.name, `${count}개`].filter(Boolean).join(' · ')}</span>
      </TileFace>
    </article>
  )
}
