/** 원고를 이루는 조각들. 누르면 그곳으로 가고, 끌면 옮긴다. 단락을 끌면 안에 든 것도 함께 옮긴다 */
import { useEffect, useRef, type ReactNode } from 'react'
import SortableJs from 'sortablejs'
import { Sparkles } from 'lucide-react'
import type { Editor } from '@tiptap/core'
import { IconButton, PaneHead } from '../../editor/view/fields'
import { countLetters } from '../blocks'
import { arrange, outlineOf, type Piece, type PieceKind } from '../outline'
import type { Writer } from '../../writing/useWriter'
import { setTarget, targetOver } from '../target'
import { useEditorDoc } from './useEditorDoc'

const CHIPS: Record<PieceKind, string> = {
  section: '단락',
  text: '글',
  image: '이미지',
  video: '동영상',
  ending: '하단 공통'
}

/** 줄을 끌 수 있는 목록으로 만든다. move는 바뀐 차례를 받는다 */
function useSorting(group: string, move: (order: number[]) => void) {
  const list = useRef<HTMLOListElement>(null)
  const latest = useRef(move)
  useEffect(() => {
    latest.current = move
  })
  useEffect(() => {
    let next: Node | null = null
    const sortable = SortableJs.create(list.current!, {
      group,
      draggable: '.movable',
      animation: 150,
      direction: 'vertical',
      forceFallback: true,
      fallbackOnBody: true,
      ghostClass: 'gap',
      onStart: ({ item }) => {
        next = item.nextSibling
      },
      onEnd: ({ item, from }) => {
        const rows = item.closest('.pieces')!.querySelectorAll<HTMLElement>('[data-piece]')
        const order = [...rows].map(row => Number(row.dataset.piece))
        // 줄은 원고를 따라 다시 그려지므로 끌기 전으로 돌려놓는다
        from.insertBefore(item, next)
        if (order.some((index, i) => index !== i)) latest.current(order)
      }
    })
    return () => sortable.destroy()
  }, [group])
  return list
}

interface RowsProps {
  pieces: Piece[]
  go: (piece: Piece) => void
  move: (order: number[]) => void
}
export function OutlinePanel({ editor, writer }: { editor: Editor; writer: Writer }) {
  const doc = useEditorDoc(editor)
  const move = (order: number[]) => editor.view.dispatch(arrange(editor.state, order))
  const go = ({ blocks, inner }: Piece) => {
    const { pos } = blocks[0] ?? inner[0].blocks[0]
    editor.commands.focus(pos + 1, { scrollIntoView: false })
    const block = editor.view.nodeDOM(pos)
    if (block instanceof HTMLElement) block.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  /** 단락 전체를 고쳐 쓸 곳으로 정한다 */
  const ask = ({ blocks, inner }: Piece) => {
    const held = [...blocks, ...inner.flatMap(piece => piece.blocks)]
    const ends = held.map(({ node, pos }) => pos + node.nodeSize)
    const { state, view } = editor
    const target = targetOver(state.doc, Math.min(...held.map(({ pos }) => pos)), Math.max(...ends))
    if (target) view.dispatch(setTarget(state, target))
  }
  const list = useSorting('sections', move)
  const { all, solid } = countLetters(doc)
  return (
    <>
      <PaneHead title="구성" />
      <ol className="scroll pieces" ref={list} aria-label="구성">
        {outlineOf(doc).map(piece => (
          <li key={piece.index} data-piece={piece.index} className={piece.fixed ? undefined : 'movable'}>
            <Row piece={piece} go={go}>
              {piece.kind === 'section' && !writer.busy && (
                <IconButton label="AI 수정" onClick={() => ask(piece)}>
                  <Sparkles size={15} />
                </IconButton>
              )}
            </Row>
            {piece.kind === 'section' && <Inner pieces={piece.inner} go={go} move={move} />}
          </li>
        ))}
      </ol>
      <dl className="letters">
        <dt>글자 수</dt>
        <dd>{all.toLocaleString()}</dd>
        <dt>공백 제외</dt>
        <dd>{solid.toLocaleString()}</dd>
      </dl>
    </>
  )
}
/** 단락 안에 든 것. 다른 단락으로도 옮긴다 */
function Inner({ pieces, go, move }: RowsProps) {
  const list = useSorting('inner', move)
  return (
    <ol ref={list}>
      {pieces.map(piece => (
        <li key={piece.index} data-piece={piece.index} className="movable">
          <Row piece={piece} go={go} />
        </li>
      ))}
    </ol>
  )
}
interface RowProps {
  piece: Piece
  go: RowsProps['go']
  children?: ReactNode
}
const Row = ({ piece, go, children }: RowProps) => (
  <div className="piece">
    <button onClick={() => go(piece)}>
      <span className="chip" data-kind={piece.kind}>
        {CHIPS[piece.kind]}
      </span>
      <span>{piece.name}</span>
    </button>
    {children}
  </div>
)
