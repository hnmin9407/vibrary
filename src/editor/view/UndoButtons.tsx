import { Redo2, Undo2 } from 'lucide-react'
import { IconButton } from './fields'

interface UndoButtonsProps {
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void
}
export const UndoButtons = ({ canUndo, canRedo, undo, redo }: UndoButtonsProps) => (
  <>
    <IconButton label="되돌리기" disabled={!canUndo} onClick={undo}>
      <Undo2 size={18} />
    </IconButton>
    <IconButton label="다시 하기" disabled={!canRedo} onClick={redo}>
      <Redo2 size={18} />
    </IconButton>
  </>
)
