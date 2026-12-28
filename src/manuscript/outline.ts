/** 원고를 옮길 수 있는 조각으로 나누고, 바뀐 순서대로 다시 잇는다 */
import { Fragment } from '@tiptap/pm/model'
import type { Node } from '@tiptap/pm/model'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import { blocksOf, type Block } from './blocks'
import { ENDING_LIST } from './endings'
import { placeName, placeNumber, VIDEO_PLACE } from './places'

export type PieceKind = 'section' | 'text' | 'image' | 'video' | 'ending'
export interface Piece {
  /** 원고에서의 차례 */
  index: number
  kind: PieceKind
  name: string
  blocks: Block[]
  /** 단락 안에서 따로 옮길 수 있는 것들 */
  inner: Piece[]
  /** 소제목이 없는 첫 단락은 옮기지 않는다 */
  fixed?: boolean
}
const INTRO = '도입'
const UNNAMED = '소제목 없음'
const ENDING_NAMES = new Set(ENDING_LIST.map(({ name }) => name))

const isPlace = ({ node }: Block) => node.type.name === 'place'
const isEnding = (block: Block) => isPlace(block) && ENDING_NAMES.has(block.node.attrs.name)
const isBlank = ({ node }: Block) => node.type.name === 'paragraph' && !node.content.size
function kindOf(block: Block): PieceKind {
  if (!isPlace(block)) return 'text'
  if (isEnding(block)) return 'ending'
  return block.node.attrs.name === VIDEO_PLACE ? 'video' : 'image'
}
/** 단락들과, 원고 맨 아래에 붙은 것들 */
export function outlineOf(doc: Node): Piece[] {
  const blocks = blocksOf(doc)
  // 맨 아래에 붙은 것은 마지막 단락에 넣지 않는다. 그 사이의 빈 줄은 앞의 것과 함께 옮긴다
  let end = blocks.length
  while (end && (isEnding(blocks[end - 1]) || isBlank(blocks[end - 1]))) end--
  while (end < blocks.length && !isEnding(blocks[end])) end++

  const pieces: Piece[] = []
  let count = 0
  const make = (kind: PieceKind, name: string, held: Block[]): Piece => ({
    index: count++,
    kind,
    name,
    blocks: held,
    inner: []
  })
  const nameOf = ({ node, pos }: Block) =>
    node.type.name === 'place' ? placeName(node, placeNumber(doc, pos)) : node.textContent
  for (const [i, block] of blocks.entries()) {
    const kind = kindOf(block)
    const section = pieces.at(-1)
    if (i >= end) {
      if (kind === 'ending') pieces.push(make(kind, nameOf(block), [block]))
      else section!.blocks.push(block)
    } else if (block.node.type.name === 'heading') {
      pieces.push(make('section', nameOf(block) || UNNAMED, [block]))
    } else if (!section) {
      const intro = { ...make('section', INTRO, []), fixed: true }
      pieces.push(intro)
      if (kind === 'text') intro.blocks.push(block)
      else intro.inner.push(make(kind, nameOf(block), [block]))
    } else {
      const last = section.inner.at(-1) ?? section
      if (kind !== 'text') section.inner.push(make(kind, nameOf(block), [block]))
      else if (last.kind === 'text' || last === section) last.blocks.push(block)
      else section.inner.push(make(kind, nameOf(block), [block]))
    }
  }
  return pieces
}
const flat = (pieces: Piece[]) => pieces.flatMap(piece => [piece, ...piece.inner])
/** 조각의 차례를 적은 대로 원고를 다시 잇는다 */
export function arrange({ doc, tr }: EditorState, order: number[]): Transaction {
  const pieces = flat(outlineOf(doc))
  const nodes = order.flatMap(index => pieces[index].blocks.map(({ node }) => node))
  return tr.replaceWith(blocksOf(doc)[0].pos, doc.content.size, Fragment.from(nodes))
}
