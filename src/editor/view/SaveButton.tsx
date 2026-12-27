/** 이미지 저장: 어느 슬라이드를 어떤 색으로 저장할지 고른다 */
import { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { useOpenWork } from '../../library/open'
import { titleOf } from '../../library/store'
import { saveImages } from '../export'
import { mainsOf } from '../model/theme'
import { finishEdit, get, slide, toast, useEditor } from '../store'
import { Choice } from './fields'
import { useLeaving } from './useLeaving'
import { usePopup } from './usePopup'

type Range = 'one' | 'all'
const SLIDES: { value: Range; name: string }[] = [
  { value: 'one', name: '이 슬라이드' },
  { value: 'all', name: '전체 슬라이드' }
]
const COLORS: { value: Range; name: string }[] = [
  { value: 'one', name: '이 색' },
  { value: 'all', name: '전체 색' }
]
interface Ranges {
  slides: Range
  colors: Range
}

export function SaveButton() {
  const work = useOpenWork()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  /** 다시 열어도 마지막에 고른 대로 */
  const [ranges, setRanges] = useState<Ranges>({ slides: 'all', colors: 'one' })
  const close = () => setOpen(false)
  const box = usePopup<HTMLDivElement>(open, close)
  const save = async () => {
    close()
    finishEdit()
    setBusy(true)
    const { doc } = get()
    const slides = ranges.slides === 'all' ? doc.slides : [slide()]
    const mains = ranges.colors === 'all' ? mainsOf(doc.theme) : [doc.theme.main]
    await saveImages(doc, titleOf({ ...work, doc }), { slides, mains }).catch(() => toast('저장하지 못함'))
    setBusy(false)
  }
  return (
    <div className="save" ref={box}>
      <button
        className="btn main"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
      >
        <Download size={16} />
        {busy ? '저장 중' : '이미지 저장'}
      </button>
      {open && <SaveBox ranges={ranges} set={patch => setRanges({ ...ranges, ...patch })} save={save} />}
    </div>
  )
}

interface SaveBoxProps {
  ranges: Ranges
  set: (patch: Partial<Ranges>) => void
  save: () => void
}
function SaveBox({ ranges, set, save }: SaveBoxProps) {
  const box = useRef<HTMLDivElement>(null)
  const colored = useEditor(s => mainsOf(s.doc.theme).length > 1)
  useLeaving(box)
  return (
    <div className="save-box" role="dialog" aria-label="이미지 저장" ref={box}>
      <Choice label="슬라이드" value={ranges.slides} options={SLIDES} set={slides => set({ slides })} reset={null} />
      {colored && (
        <Choice label="색" value={ranges.colors} options={COLORS} set={colors => set({ colors })} reset={null} />
      )}
      <button className="btn main" onClick={save}>
        저장
      </button>
    </div>
  )
}
