/** 거래처에 올려 둔 이미지를 넣는 자리. 넣을 이미지는 팝업에서 고른다 */
import { useState, type CSSProperties } from 'react'
import type { Picture } from '../../editor/model/theme'
import { Popup } from '../../editor/view/Popup'
import type { ClinicPhoto } from '../../library/store'

/** 팝업의 한 줄에 놓는 이미지 수 */
const COLUMNS_MAX = 3

interface PhotoSpotProps {
  name: string
  photos: ClinicPhoto[]
  picture?: Picture
  chosen: string | null
  editable: boolean
  choose: (id: string) => void
}
export function PhotoSpot({ name, photos, picture, chosen, editable, choose }: PhotoSpotProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const title = picture ? '이미지 변경' : '이미지 선택'
  const choices = photos.length > (picture ? 1 : 0)
  return (
    <div className="photo-spot">
      {picture ? <img className="cover" src={picture.src} alt="" /> : <span>{name}</span>}
      {editable && choices && (
        <button className="btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {title}
        </button>
      )}
      {open && (
        <Popup title={title} close={close}>
          <div
            className="scroll photo-choices"
            style={{ '--columns': Math.min(photos.length, COLUMNS_MAX) } as CSSProperties}
          >
            {photos.map(({ id, src }, i) => (
              <button
                key={id}
                aria-label={`${name} ${i + 1}`}
                aria-pressed={id === chosen}
                onClick={() => {
                  close()
                  choose(id)
                }}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        </Popup>
      )}
    </div>
  )
}
