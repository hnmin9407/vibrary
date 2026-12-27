/** 다른 메인색에서 대신 보일 이미지 하나. 비워 두면 원래 이미지를 쓴다 */
import type { CSSProperties } from 'react'
import { Plus } from 'lucide-react'
import type { Picture } from '../../../editor/model/theme'
import { pickPhotos } from '../../draft'
import { RemoveButton } from '../RemoveButton'

interface ColorPhotoProps {
  label: string
  main: string
  picture?: Picture
  set: (picture?: Picture) => void
}
export function ColorPhoto({ label, main, picture, set }: ColorPhotoProps) {
  const pick = async () => {
    const [added] = await pickPhotos({ multiple: false })
    if (added) set({ src: added.src, w: added.w, h: added.h })
  }
  return (
    <div className="clinic-photo" style={{ '--fill': main } as CSSProperties}>
      <button type="button" aria-label={label} data-tip={label} onClick={pick}>
        {picture ? <img src={picture.src} alt="" /> : <Plus size={14} />}
      </button>
      {picture && <RemoveButton label={`${label} 삭제`} remove={() => set()} />}
    </div>
  )
}
