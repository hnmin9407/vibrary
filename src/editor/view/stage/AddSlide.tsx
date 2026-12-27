/** 목록 끝의 +. 레이아웃을 크게 보고 고르는 팝업을 연다 */
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus } from 'lucide-react'
import { themeReady } from '../../actions'
import { usePopup } from '../usePopup'
import { LayoutPopup } from './LayoutPopup'

interface AddSlideProps {
  width: number
  height: number
}
export function AddSlide({ width, height }: AddSlideProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  const show = async () => {
    // 슬라이드를 그리려면 글꼴이 먼저 있어야 한다
    await themeReady()
    setOpen(true)
  }
  return (
    <>
      <button
        className="add"
        aria-label="슬라이드 추가"
        aria-haspopup="dialog"
        data-tip="슬라이드 추가"
        style={{ width, height }}
        onClick={show}
      >
        <Plus size={18} />
      </button>
      {open && createPortal(<LayoutPopup box={box} close={close} />, document.body)}
    </>
  )
}
