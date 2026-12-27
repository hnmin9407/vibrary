/** 화면 가운데에 뜨는 팝업 */
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { IconButton, PaneHead } from './fields'
import { useLeaving } from './useLeaving'
import { usePopup } from './usePopup'

interface PopupProps {
  title: string
  close: () => void
  children: ReactNode
}
export function Popup({ title, close, children }: PopupProps) {
  const back = useRef<HTMLDivElement>(null)
  const box = usePopup<HTMLDivElement>(true, close)
  useLeaving(back)
  useEffect(() => box.current!.focus(), [box])
  return createPortal(
    <div className="popup-back" ref={back}>
      {/* 뒤의 편집 화면이 글쇠를 받지 않게 한다 */}
      <div
        className="popup"
        role="dialog"
        aria-modal
        aria-label={title}
        tabIndex={-1}
        ref={box}
        onKeyDown={e => e.stopPropagation()}
      >
        <PaneHead title={title}>
          <IconButton label="닫기" onClick={close}>
            <X size={16} />
          </IconButton>
        </PaneHead>
        {children}
      </div>
    </div>,
    document.body
  )
}
