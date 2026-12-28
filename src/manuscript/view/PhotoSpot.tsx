/** 이미지가 놓이는 자리. 거래처에 올려 둔 것은 팝업에서 골라 넣고, 슬라이드는 이미지 편집기에서 고친다 */
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Popup } from '../../editor/view/Popup'
import type { ClinicPhoto } from '../../library/store'

/** 팝업의 한 줄에 놓는 이미지 수 */
const COLUMNS_MAX = 3

interface PhotoSpotProps {
  name: string
  photos: ClinicPhoto[]
  picture?: ReactNode
  chosen: string | null
  editable: boolean
  choose: (id: string) => void
  /** 이미지 편집기에서 연다 */
  edit?: () => void
}
export function PhotoSpot({ name, photos, picture, chosen, editable, choose, edit }: PhotoSpotProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const title = picture ? '이미지 변경' : '이미지 선택'
  const choices = photos.length > (picture ? 1 : 0)
  return (
    <div className="photo-spot">
      {picture ?? <span>{name}</span>}
      {editable && (choices || edit) && (
        <div className="spot-tools">
          {choices && (
            <button className="btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              {title}
            </button>
          )}
          {edit && (
            <button className="btn" onClick={edit}>
              이미지 수정
            </button>
          )}
        </div>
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
