/** 단추들이 부르는 동작 */
import type { Editor, JSONContent } from '@tiptap/core'
import { NodeSelection, TextSelection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import type { QuoteLook } from './config'

/** 지금 블록 아래에 넣는다. 지금 블록이 빈 문단이면 그 자리에 넣는다 */
export function insertBlock(editor: Editor, block: JSONContent) {
  const { state, view } = editor
  const { $from } = state.selection
  const current = $from.node(1) ?? state.doc.nodeAt($from.pos)
  const start = $from.depth ? $from.before(1) : $from.pos
  const end = start + current.nodeSize
  const empty = current.type.name === 'paragraph' && !current.content.size
  const node = state.schema.nodeFromJSON(block)
  const { tr } = state
  tr.replaceWith(empty ? start : end, end, node)
  const at = empty ? start : end
  // 마지막에 넣었으면 이어서 쓸 문단을 둔다
  if (at + node.nodeSize === tr.doc.content.size) tr.insert(at + node.nodeSize, state.schema.nodes.paragraph.create())
  // 글을 쓸 수 있는 블록이면 그 안에서, 아니면 다음 문단에서 이어 쓴다
  tr.setSelection(TextSelection.near(tr.doc.resolve(node.isAtom ? at + node.nodeSize : at + 1)))
  view.dispatch(tr.scrollIntoView())
  view.focus()
}
/** 제목 끝에서 Enter를 누르면 아래의 빈 문단으로 간다. 빈 문단이 없으면 false를 돌려주어 새 문단이 생긴다 */
export function leaveTitle(editor: Editor) {
  const { $from, empty } = editor.state.selection
  if (!empty || $from.parent.type.name !== 'title' || $from.parentOffset < $from.parent.content.size) return false
  const next = editor.state.doc.child(1)
  if (next.type.name !== 'paragraph' || next.content.size) return false
  return editor.commands.focus($from.after() + 1)
}
/** 같은 모양을 다시 고르면 풀린다 */
export function toggleQuote(editor: Editor, look: QuoteLook) {
  const chain = editor.chain().focus()
  if (editor.isActive('blockquote', { look })) chain.lift('blockquote').run()
  else if (editor.isActive('blockquote')) chain.updateAttributes('blockquote', { look }).run()
  else chain.wrapIn('blockquote', { look }).run()
}
/** 몇 번째 블록을 통째로 고른다 */
export function selectBlock(view: EditorView, index: number) {
  const { doc, tr } = view.state
  let pos = 0
  for (let i = 0; i < index; i++) pos += doc.child(i).nodeSize
  const selection = NodeSelection.create(doc, pos)
  view.dispatch(tr.setSelection(selection))
  view.focus()
  return selection
}
/** 블록을 끌기 시작한다. 놓는 것은 편집기가 맡는다 */
export function dragBlock(view: EditorView, index: number, data: DataTransfer) {
  const slice = selectBlock(view, index).content()
  const { dom, text } = view.serializeForClipboard(slice)
  data.setData('text/html', dom.innerHTML)
  data.setData('text/plain', text)
  data.effectAllowed = 'move'
  data.setDragImage(view.dom.children[index], 0, 0)
  view.dragging = { slice, move: true }
}
