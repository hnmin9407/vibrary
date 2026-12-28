/** 원고의 정해 둔 곳을 AI가 읽을 글로 바꾸고, 고쳐 쓴 답을 그 자리에 넣는다 */
import type { Editor } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { Fragment, type Node } from '@tiptap/pm/model'
import { sourceOf } from '../imaging/source'
import { blocksOf } from '../manuscript/blocks'
import { setTarget, targetIn } from '../manuscript/target'
import { generate } from './ai'
import { rewriteRequest, type Assignment } from './prompts'
import type { BlocksAnswer, PhraseAnswer, RewriteBlock } from './schemas'
import { inline, textBlock } from './toManuscript'

/** 굵은 구절은 **로 감싼다 */
function marked(parent: Node, from = 0, to = parent.content.size) {
  let text = ''
  parent.nodesBetween(from, to, (node, pos) => {
    if (node.type.name === 'hardBreak') text += ' '
    if (!node.isText) return
    const piece = node.text!.slice(Math.max(from - pos, 0), to - pos)
    text += node.marks.some(({ type }) => type.name === 'bold') ? `**${piece}**` : piece
  })
  return text
}
const children = ({ content }: Node) => content.content
const joined = (node: Node, between: string) =>
  children(node)
    .map(child => marked(child))
    .join(between)

function toBlock(node: Node, index: number): RewriteBlock {
  switch (node.type.name) {
    case 'paragraph':
      return { kind: 'paragraph', text: marked(node) }
    case 'heading':
      return { kind: 'heading', text: node.textContent }
    case 'blockquote':
      return { kind: 'question', text: joined(node, ' ') }
    case 'bulletList':
    case 'orderedList':
      return { kind: 'list', text: joined(node, '\n') }
    case 'table':
      return { kind: 'table', text: '', rows: children(node).map(row => children(row).map(cell => marked(cell))) }
    case 'place':
      return { kind: 'keep', text: `${index + 1}: ${node.attrs.name ?? '이미지'}` }
    default:
      return { kind: 'keep', text: `${index + 1}: 구분선` }
  }
}
const keyOf = ({ kind, text, rows = [] }: RewriteBlock) => JSON.stringify([kind, text, rows])

/** 고치지 않은 블록과 이미지의 자리는 원래 것을 그대로 쓴다. 답에서 빠진 자리는 뒤에 남긴다 */
function merge(old: Node[], sent: RewriteBlock[], { blocks }: BlocksAnswer, accent: string) {
  const left = new Map(old.map((node, i) => [keyOf(sent[i]), node]))
  const { schema } = old[0].type
  const next = blocks.flatMap((block): Node[] => {
    const same = left.get(keyOf(block))
    if (same) {
      left.delete(keyOf(block))
      return [same]
    }
    const { kind, ...rest } = block
    const made = kind === 'keep' ? null : textBlock({ kind, ...rest }, accent)
    return made ? [schema.nodeFromJSON(made)] : []
  })
  return [...next, ...[...left.values()].filter(({ isAtom }) => isAtom)]
}

/** change가 비면 새로 쓴다. accent: 강조한 구절의 색 */
export async function rewrite(
  editor: Editor,
  assignment: Assignment,
  accent: string,
  change: string,
  signal: AbortSignal
) {
  const { doc } = editor.state
  const { from, to, phrase } = targetIn(editor.state)!
  const old = blocksOf(doc).flatMap(({ node, pos }) => (pos >= from && pos < to ? [node] : []))
  const $from = doc.resolve(from)
  const start = $from.start()
  const sent = phrase ? marked($from.parent, from - start, to - start) : old.map(toBlock)
  const request = rewriteRequest(assignment, sourceOf(doc.toJSON()).text, sent, change)
  const answer = await generate<PhraseAnswer | BlocksAnswer>(request, signal)
  const now = targetIn(editor.state)
  if (signal.aborted || !now) return
  const { schema } = editor.state
  const bare = $from.parent.type.name === 'title'
  const nodes =
    'text' in answer
      ? bare
        ? [schema.text(answer.text.replaceAll('**', ''))]
        : inline(answer.text, accent).map(node => schema.nodeFromJSON(node))
      : merge(old, sent as RewriteBlock[], answer, accent)
  if (!nodes.length) return
  editor.view.dispatch(closeHistory(setTarget(editor.state, null).replaceWith(now.from, now.to, Fragment.from(nodes))))
}
