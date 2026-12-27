import type { Editor, JSONContent } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { saveWork } from '../library/store'

/** 원고 전체를 바꾼다. 지금 원고를 먼저 버전으로 남긴다 */
export async function replaceManuscript(editor: Editor, workId: string, manuscript: JSONContent) {
  const next = editor.schema.nodeFromJSON(manuscript)
  next.check()
  await saveWork(workId, 'manuscript', editor.getJSON())
  await saveWork(workId, 'manuscript', manuscript, { keep: true })
  const { doc, tr } = editor.state
  // 바로 앞에 쓴 글과 함께 되돌려지지 않게 한다
  editor.view.dispatch(closeHistory(tr.replaceWith(0, doc.content.size, next.content)))
}
