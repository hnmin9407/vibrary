/** 제목 아래의 블록과, 소제목으로 나뉘는 단락 */
import { Fragment, type Node } from '@tiptap/pm/model'
import type { EditorState, Transaction } from '@tiptap/pm/state'

interface Block {
  node: Node
  pos: number
}
/** 제목을 뺀 블록들 */
export function blocksOf(doc: Node): Block[] {
  const blocks: Block[] = []
  doc.forEach((node, pos, i) => {
    if (i) blocks.push({ node, pos })
  })
  return blocks
}
export interface Section {
  /** 소제목이 없는 도입부는 null */
  name: string | null
  blocks: Block[]
}
export function sectionsOf(doc: Node): Section[] {
  const sections: Section[] = []
  for (const block of blocksOf(doc)) {
    const isHead = block.node.type.name === 'heading'
    if (isHead || !sections.length) sections.push({ name: isHead ? block.node.textContent : null, blocks: [] })
    sections.at(-1)!.blocks.push(block)
  }
  return sections
}
/** 단락을 통째로 옮긴다 */
export function moveSection({ doc, tr }: EditorState, from: number, to: number): Transaction {
  const sections = sectionsOf(doc)
  sections.splice(to, 0, ...sections.splice(from, 1))
  const nodes = sections.flatMap(({ blocks }) => blocks.map(({ node }) => node))
  return tr.replaceWith(blocksOf(doc)[0].pos, doc.content.size, Fragment.from(nodes))
}
/** 본문의 글자 수 */
export function countLetters(doc: Node) {
  const text = blocksOf(doc)
    .map(({ node }) => node.textBetween(0, node.content.size, '\n', '\n'))
    .join('\n')
    .replace(/\n/g, '')
  return { all: text.length, solid: text.replace(/\s/g, '').length }
}
/** 다른 원고에 똑같은 것이 없는 블록들 */
export function changedBlocks(doc: Node, other: Node): Block[] {
  const same = new Set(blocksOf(other).map(({ node }) => JSON.stringify(node)))
  return blocksOf(doc).filter(({ node }) => !same.has(JSON.stringify(node)))
}
