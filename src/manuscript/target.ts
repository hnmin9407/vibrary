/** AI로 고쳐 쓰려고 정해 둔 곳. 기다리는 동안 다른 곳을 고쳐도 따라간다 */
import type { Node } from '@tiptap/pm/model'
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Selection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { blocksOf } from './blocks'

export interface Target {
  from: number
  to: number
  /** 문장 안의 일부인지. 아니면 블록들 */
  phrase: boolean
}
const key = new PluginKey<Target | null>('target')
export const targetIn = (state: EditorState) => key.getState(state) ?? null
export const setTarget = ({ tr }: EditorState, target: Target | null) => tr.setMeta(key, target)

export const targeting = () =>
  new Plugin<Target | null>({
    key,
    state: {
      init: () => null,
      apply(tr, target) {
        const next: Target | null | undefined = tr.getMeta(key)
        if (next !== undefined) return next
        if (!target || !tr.docChanged) return target
        const [from, to] = [tr.mapping.map(target.from, 1), tr.mapping.map(target.to, -1)]
        return from < to ? { ...target, from, to } : null
      }
    },
    props: {
      decorations(state) {
        const target = targetIn(state)
        if (!target) return null
        return DecorationSet.create(state.doc, [Decoration.inline(target.from, target.to, { class: 'target' })])
      }
    }
  })

/** 고른 것이 한 블록의 일부면 그 말만, 아니면 걸친 블록 모두. 고쳐 쓸 글이 없으면 null */
export function targetOf(doc: Node, selection: Selection): Target | null {
  const { from, to, $from, $to, empty } = selection
  if (empty || !(selection instanceof TextSelection || selection instanceof NodeSelection)) return null
  if ($from.parent.isTextblock && $from.sameParent($to)) {
    const { type, content } = $from.parent
    if (type.name === 'title' || to - from < content.size) return { from, to, phrase: true }
  }
  return targetOver(doc, from, to)
}
/** from과 to에 걸친 블록 모두. 제목은 넣지 않는다 */
export function targetOver(doc: Node, from: number, to: number): Target | null {
  const blocks = blocksOf(doc).filter(({ node, pos }) => pos < to && pos + node.nodeSize > from)
  if (!blocks.some(({ node }) => node.textContent.trim())) return null
  const last = blocks.at(-1)!
  return { from: blocks[0].pos, to: last.pos + last.node.nodeSize, phrase: false }
}
