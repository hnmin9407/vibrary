/** 원고에서 말을 찾아 표시하고 바꾼다 */
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export function findText(doc: Node, word: string) {
  const found: { from: number; to: number }[] = []
  if (!word) return found
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return
    // 줄 바꿈도 한 글자로 세어 글자의 자리가 원고의 자리와 같다
    const text = node.textBetween(0, node.content.size, undefined, '\n')
    for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
      const from = pos + 1 + at
      found.push({ from, to: from + word.length })
    }
  })
  return found
}

const key = new PluginKey<string>('finder')
export const finder = () =>
  new Plugin<string>({
    key,
    state: { init: () => '', apply: (tr, word) => tr.getMeta(key) ?? word },
    props: {
      decorations: state =>
        DecorationSet.create(
          state.doc,
          findText(state.doc, key.getState(state)!).map(({ from, to }) =>
            Decoration.inline(from, to, { class: 'found' })
          )
        )
    }
  })
export const showFound = ({ tr }: EditorState, word: string) => tr.setMeta(key, word)

export function replaceText({ doc, tr }: EditorState, word: string, to: string) {
  for (const { from, to: end } of findText(doc, word).toReversed()) tr.insertText(to, from, end)
  return tr
}
