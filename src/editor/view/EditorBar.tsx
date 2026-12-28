/** 편집 화면의 위쪽: 되돌리기, 확대, 색 골라 보기, 이미지 저장, 속성 패널 여닫기 */
import { PanelRight } from 'lucide-react'
import { ZOOM } from '../config'
import { WorkBar } from '../../library/view/WorkBar'
import { showMain } from '../actions'
import { redo, set, undo, useEditor } from '../store'
import { ColorDots } from './ColorDots'
import { IconButton } from './fields'
import { SaveButton } from './SaveButton'
import { UndoButtons } from './UndoButtons'
import { ZoomBar, type ZoomBarProps } from './ZoomBar'

export function EditorBar({ problem, ...zoom }: Omit<ZoomBarProps, 'range' | 'home'> & { problem: string | null }) {
  const doc = useEditor(s => s.doc)
  const props = useEditor(s => s.props)
  const canUndo = useEditor(s => s.canUndo)
  const canRedo = useEditor(s => s.canRedo)
  return (
    <WorkBar part="doc" current={{ doc }} problem={problem}>
      <UndoButtons {...{ canUndo, canRedo, undo, redo }} />
      <ZoomBar range={ZOOM} home="화면에 맞추기" {...zoom} />
      <ColorDots theme={doc.theme} show={showMain} />
      <SaveButton />
      <IconButton label="속성" on={props} onClick={() => set({ props: !props })}>
        <PanelRight size={18} />
      </IconButton>
    </WorkBar>
  )
}
