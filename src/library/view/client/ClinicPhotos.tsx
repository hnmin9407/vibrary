/** 거래처에 올려 두는 이미지들 */
import { Plus } from 'lucide-react'
import { pickPhotos } from '../../draft'
import type { ClinicPhoto } from '../../store'
import { RemoveButton } from '../RemoveButton'

interface ClinicPhotosProps {
  label: string
  photos?: ClinicPhoto[]
  edit: (change: (list: ClinicPhoto[]) => ClinicPhoto[]) => void
}
export function ClinicPhotos({ label, photos = [], edit }: ClinicPhotosProps) {
  const add = async () => {
    const added = await pickPhotos()
    if (added.length) edit(list => [...list, ...added])
  }
  return (
    <div className="clinic-photos" role="group" aria-label={`${label} 목록`}>
      {photos.map(({ id, src }) => (
        <div key={id}>
          <img src={src} alt="" />
          <RemoveButton label="이미지 삭제" remove={() => edit(list => list.filter(p => p.id !== id))} />
        </div>
      ))}
      <button type="button" onClick={add}>
        <Plus size={18} />
        이미지 추가
      </button>
    </div>
  )
}
