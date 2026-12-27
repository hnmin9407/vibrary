/** 거래처에 올려 두는 이미지들 */
import { Plus } from 'lucide-react'
import { addPhotos, dropPhoto, type Pile } from '../../draft'
import type { Client } from '../../store'
import { RemoveButton } from '../RemoveButton'

interface ClinicPhotosProps {
  label: string
  client: Client
  pile: Pile
}
export const ClinicPhotos = ({ label, client, pile }: ClinicPhotosProps) => (
  <div className="clinic-photos" role="group" aria-label={`${label} 목록`}>
    {(client[pile] ?? []).map(({ id, src }) => (
      <div key={id}>
        <img src={src} alt="" />
        <RemoveButton label="이미지 삭제" remove={() => dropPhoto(client.id, pile, id)} />
      </div>
    ))}
    <button type="button" onClick={() => addPhotos(client.id, pile)}>
      <Plus size={18} />
      이미지 추가
    </button>
  </div>
)
