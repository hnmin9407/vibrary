/** 제목 아래의 블록들 */
import type { Node } from '@tiptap/pm/model'

export interface Block {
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
