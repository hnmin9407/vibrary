/** 누르면 색들이 아래에 열리는 단추 */
import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { IconButton, keepFocus } from '../../editor/view/fields'
import { usePopup } from '../../editor/view/usePopup'

const NONE = '없음'

interface SwatchButtonProps {
  label: string
  Icon: LucideIcon
  value: string | null
  colors: string[]
  /** null: 색을 없앤다 */
  set: (color: string | null) => void
}
export function SwatchButton({ label, Icon, value, colors, set }: SwatchButtonProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  return (
    <div className="swatch-button" ref={box}>
      <IconButton label={label} on={!!value} onClick={() => setOpen(!open)}>
        <Icon size={17} />
      </IconButton>
      {open && (
        <div className="swatches" role="group" aria-label={`${label} 고르기`}>
          {[...colors, null].map(color => (
            <button
              key={color}
              type="button"
              className={color ? undefined : 'none'}
              aria-label={`${label} ${color ?? NONE}`}
              aria-pressed={color === value}
              style={color ? { background: color } : undefined}
              onMouseDown={keepFocus}
              onClick={() => {
                close()
                set(color)
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
