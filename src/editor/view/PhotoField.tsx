import { Image, Trash2 } from 'lucide-react'
import type { ImageEl } from '../model/types'
import { IconButton } from './fields'

interface PhotoFieldProps {
  src: string | null
  fit?: ImageEl['fit']
  pick: () => void
  /** AI로 만드는 칸을 여닫는 단추. 주지 않으면 단추가 없다 */
  make?: { open: boolean; toggle: () => void }
  /** 사진을 지우는 단추. 주지 않으면 단추가 없다 */
  remove?: { label: string; run: () => void }
}
/** 지금 사진을 보이고, 누르면 사진을 고른다 */
export const PhotoField = ({ src, fit, pick, make, remove }: PhotoFieldProps) => (
  <div className="photo-field" style={{ backgroundImage: src ? `url("${src}")` : undefined, backgroundSize: fit }}>
    <button type="button" className="pick" onClick={pick}>
      {!src && <Image size={28} />}
      <span>{src ? '사진 바꾸기' : '사진 넣기'}</span>
    </button>
    {make && (
      <button type="button" className="make" aria-expanded={make.open} onClick={make.toggle}>
        AI 생성
      </button>
    )}
    {remove && (
      <IconButton label={remove.label} onClick={remove.run}>
        <Trash2 size={14} />
      </IconButton>
    )}
  </div>
)
