/** 거래처에 올려 두는 이미지들 */
import { Plus } from 'lucide-react'
import type { Picture } from '../../../editor/model/theme'
import { pickPhotos } from '../../draft'
import type { ClinicPhoto } from '../../store'
import { RemoveButton } from '../RemoveButton'
import { ColorPhoto } from './ColorPhoto'

interface ClinicPhotosProps {
  label: string
  photos?: ClinicPhoto[]
  /** 이미지마다 메인색에 맞춘 것을 따로 올릴 수 있는 색들. 첫 색은 이미지 자신이 맡는다 */
  mains?: string[]
  edit: (change: (list: ClinicPhoto[]) => ClinicPhoto[]) => void
}
export function ClinicPhotos({ label, photos = [], mains = [], edit }: ClinicPhotosProps) {
  const add = async () => {
    const added = await pickPhotos({ multiple: true })
    if (added.length) edit(list => [...list, ...added])
  }
  const setColor = (id: string, at: number, picture?: Picture) =>
    edit(list =>
      list.map(p => {
        if (p.id !== id) return p
        const { [at]: _, ...rest } = p.colors ?? {}
        return { ...p, colors: picture ? { ...rest, [at]: picture } : rest }
      })
    )
  return (
    <div className="clinic-photos" role="group" aria-label={`${label} 목록`}>
      {photos.map(({ id, src, colors }) => (
        <div key={id}>
          <div className="clinic-photo">
            <img src={src} alt="" />
            <RemoveButton label="이미지 삭제" remove={() => edit(list => list.filter(p => p.id !== id))} />
          </div>
          {mains.length > 1 && (
            <div className="photo-colors">
              {mains.slice(1).map((main, i) => (
                <ColorPhoto
                  key={i}
                  label={`색 ${i + 2} 이미지`}
                  main={main}
                  picture={colors?.[i + 1]}
                  set={picture => setColor(id, i + 1, picture)}
                />
              ))}
            </div>
          )}
        </div>
      ))}
      <button type="button" className="clinic-photo" onClick={add}>
        <Plus size={18} />
        이미지 추가
      </button>
    </div>
  )
}
