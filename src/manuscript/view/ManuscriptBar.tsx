/** 원고 화면의 위쪽: 되돌리기, 확대, 색 골라 보기, 복사, .docx 저장 */
import { useState } from 'react'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { Copy, Download } from 'lucide-react'
import { toast } from '../../editor/store'
import { ColorDots } from '../../editor/view/ColorDots'
import { MenuButton } from '../../editor/view/Menu'
import { UndoButtons } from '../../editor/view/UndoButtons'
import { useOpenClient, useOpenWork } from '../../library/open'
import { titleOf } from '../../library/store'
import { ZoomBar } from '../../editor/view/ZoomBar'
import { WorkBar } from '../../library/view/WorkBar'
import { download, fileName } from '../../storage/download'
import { PAPER_ZOOM } from '../config'
import { copyBody } from '../export/html'
import { useEditorDoc } from './useEditorDoc'

/** 끝나면 알린다 */
const copying = (work: Promise<void>) =>
  work.then(
    () => toast('복사됨'),
    () => toast('복사하지 못함')
  )

interface ManuscriptBarProps {
  editor: Editor
  problem: string | null
  show: (main: string) => void
  zoom: number
  setZoom: (zoom: number) => void
}
export function ManuscriptBar({ editor, problem, show, zoom, setZoom }: ManuscriptBarProps) {
  const doc = useEditorDoc(editor)
  const { doc: images } = useOpenWork()
  const can = useEditorState({
    editor,
    selector: ({ editor }) => ({ canUndo: editor.can().undo(), canRedo: editor.can().redo() })
  })
  return (
    <WorkBar part="manuscript" current={{ manuscript: doc.toJSON() }} problem={problem}>
      <UndoButtons
        {...can}
        undo={() => editor.chain().focus().undo().run()}
        redo={() => editor.chain().focus().redo().run()}
      />
      <ZoomBar
        range={PAPER_ZOOM}
        home="원래 크기"
        scale={zoom}
        zoom={zoom === 1 ? null : zoom}
        setZoom={z => setZoom(z ?? 1)}
      />
      <ColorDots theme={images.theme} show={show} />
      <MenuButton
        label="복사"
        className="btn"
        groups={[
          [
            { name: '본문', run: () => copying(copyBody(editor.state.doc)) },
            {
              name: '제목',
              run: () => copying(navigator.clipboard.writeText(editor.state.doc.firstChild!.textContent))
            }
          ]
        ]}
      >
        <Copy size={16} />
        복사
      </MenuButton>
      <DocxButton editor={editor} />
    </WorkBar>
  )
}

function DocxButton({ editor }: { editor: Editor }) {
  const work = useOpenWork()
  const client = useOpenClient()
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      const { docxOf } = await import('../export/docx')
      const title = titleOf({ ...work, manuscript: editor.getJSON() })
      download(`${fileName(`${title} 원고`)}.docx`, await docxOf(editor.state.doc, client, work))
    } catch {
      toast('저장하지 못함')
    }
    setBusy(false)
  }
  return (
    <button className="btn main" disabled={busy} onClick={save}>
      <Download size={16} />
      .docx 저장
    </button>
  )
}
