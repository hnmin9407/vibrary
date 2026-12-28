import { Plus } from 'lucide-react'
import { MenuButton } from '../../editor/view/Menu'
import { addWork, type Folder } from '../store'
import { newItems } from './menus'

const NAME = '새 작업'

/** 작업이나 폴더를 만든다. 폴더 안에서는 바로 작업을 만든다 */
export function AddMenu({ clientId, folder }: { clientId: string; folder?: Folder }) {
  const face = (
    <>
      <Plus size={16} />
      {NAME}
    </>
  )
  if (folder)
    return (
      <button className="btn main" onClick={() => addWork(clientId, folder.id)}>
        {face}
      </button>
    )
  return (
    <MenuButton label={NAME} className="btn main" groups={[newItems(clientId)]}>
      {face}
    </MenuButton>
  )
}
