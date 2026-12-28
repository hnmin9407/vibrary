/** 원고에서 고른 글 아래에 나타나는 AI 수정 단추와, 누르면 열리는 고쳐 쓰는 창 */
import { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { Sparkles, X } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { setTarget, targetIn, targetOf, type Target } from '../../manuscript/target'
import type { Writer } from '../useWriter'
import { AskAgain } from './AskAgain'

interface Spot {
  target: Target
  /** 고쳐 쓸 곳으로 정했는지. 아니면 고르기만 한 것 */
  open: boolean
  top: number
}
/** 고른 글의 바로 아래. 종이를 확대하면 화면의 길이와 종이 안의 길이가 다르다 */
function bottomOf({ view }: Editor, { to, phrase }: Target) {
  const last = view.state.doc.resolve(to).nodeBefore
  const block = phrase || !last ? null : view.nodeDOM(to - last.nodeSize)
  const { bottom } = block instanceof HTMLElement ? block.getBoundingClientRect() : view.coordsAtPos(to, -1)
  return (bottom - view.dom.getBoundingClientRect().top) / view.dom.currentCSSZoom!
}
function spotOf(editor: Editor): Spot | null {
  const { state } = editor
  const chosen = targetIn(state)
  const target = chosen ?? targetOf(state.doc, state.selection)
  return target && { target, open: !!chosen, top: bottomOf(editor, target) }
}

export function RewriteBox({ editor, writer }: { editor: Editor; writer: Writer }) {
  const [spot, setSpot] = useState<Spot | null>(null)
  /** 끌어서 고르는 동안에는 단추가 따라다니지 않는다 */
  const [pressing, setPressing] = useState(false)
  const box = useRef<HTMLElement>(null)
  const { busy, stop, rewrite } = writer
  useEffect(() => {
    const follow = () => setSpot(spotOf(editor))
    const press = () => setPressing(true)
    const release = () => setPressing(false)
    const { dom } = editor.view
    follow()
    editor.on('transaction', follow)
    dom.addEventListener('pointerdown', press)
    window.addEventListener('pointerup', release)
    window.addEventListener('dragend', release)
    return () => {
      editor.off('transaction', follow)
      dom.removeEventListener('pointerdown', press)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('dragend', release)
    }
  }, [editor])
  const choose = (target: Target | null) => editor.view.dispatch(setTarget(editor.state, target))
  const close = () => {
    stop()
    choose(null)
  }
  const open = !!spot?.open
  useEffect(() => {
    if (!open) return
    box.current!.querySelector('textarea')!.focus({ preventScroll: true })
    box.current!.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [open])

  if (!spot || (busy && busy.what !== 'part') || (!open && pressing)) return null
  return (
    <div className="rewrite" style={{ top: spot.top }}>
      {open ? (
        <section role="dialog" aria-label="AI 수정" ref={box} onKeyDown={e => e.key === 'Escape' && close()}>
          <header>
            <h3>AI 수정</h3>
            <IconButton label="닫기" onClick={close}>
              <X size={16} />
            </IconButton>
          </header>
          <AskAgain label="원고 생성" since={busy?.since} stop={stop} again={() => rewrite()} fix={rewrite} />
        </section>
      ) : (
        <button type="button" className="btn" onMouseDown={e => e.preventDefault()} onClick={() => choose(spot.target)}>
          <Sparkles size={15} />
          AI 수정
        </button>
      )}
    </div>
  )
}
