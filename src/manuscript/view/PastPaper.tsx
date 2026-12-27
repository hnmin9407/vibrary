/** 지난 원고. 지금 원고에 없는 블록에 표시가 있다 */
import { useState } from 'react'
import type { Editor } from '@tiptap/core'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { EditorContent, useEditor } from '@tiptap/react'
import { toast } from '../../editor/store'
import { whenOf } from '../../library/useVersions'
import { upgradeManuscript } from '../../storage/upgradeManuscript'
import { changedBlocks } from '../blocks'
import { replaceManuscript } from '../replace'
import { EXTENSIONS } from '../schema'
import type { Past } from './PastList'

interface PastPaperProps {
  past: Past
  editor: Editor
  close: () => void
}
export function PastPaper({ past, editor, close }: PastPaperProps) {
  const [manuscript] = useState(() => upgradeManuscript(past.manuscript))
  const [now] = useState(editor.state.doc)
  const viewer = useEditor({
    extensions: EXTENSIONS,
    content: manuscript,
    editable: false,
    editorProps: {
      decorations: ({ doc }) =>
        DecorationSet.create(
          doc,
          changedBlocks(doc, now).map(({ node, pos }) =>
            Decoration.node(pos, pos + node.nodeSize, { class: 'changed' })
          )
        )
    }
  })
  const back = async () => {
    try {
      await replaceManuscript(editor, past.workId, manuscript)
      close()
    } catch {
      toast('불러오지 못함')
    }
  }
  return (
    <main className="desk">
      <div className="format past">
        <b>{whenOf(past)}</b>
        <button className="btn" onClick={close}>
          닫기
        </button>
        <button className="btn" onClick={back}>
          이 버전으로
        </button>
      </div>
      <div className="scroll">
        <EditorContent className="paper" editor={viewer} />
      </div>
    </main>
  )
}
