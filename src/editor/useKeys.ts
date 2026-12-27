/** 단축키와 복사·붙여넣기 */
import { useEffect } from 'react'
import { NUDGE } from './config'
import { elOf } from './model/groups'
import { finishEdit, get, redo, select, slide, startEdit, undo } from './store'
import * as actions from './actions'
import { isField, isTyping } from './typing'

/** 앱에서 복사했다는 표시 */
const CLIP_TYPE = 'application/x-blog-studio'

type Shortcut = (e: KeyboardEvent) => void
/** Ctrl과 함께 누르는 키. 한글 입력 상태에서도 같도록 글쇠 자리(code)로 찾는다 */
const WITH_CTRL: Record<string, Shortcut> = {
  KeyZ: e => (e.shiftKey ? redo : undo)(),
  KeyY: redo,
  KeyD: actions.duplicate,
  KeyA: actions.selectAll,
  KeyG: e => (e.shiftKey ? actions.unbundle : actions.bundle)(),
  BracketRight: e => actions.order(e.shiftKey ? 'front' : 'up'),
  BracketLeft: e => actions.order(e.shiftKey ? 'back' : 'down')
}
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
}

/** Ctrl 없이 누르는 키. 할 일이 없으면 undefined */
function plainShortcut(e: KeyboardEvent): Shortcut | undefined {
  const { sel, framing } = get()
  if (e.key === 'Delete' || e.key === 'Backspace') return actions.remove
  if (e.key === 'Escape') return framing ? () => select(sel) : actions.selectParent
  if (!sel.length) return
  const arrow = ARROWS[e.key]
  const distance = e.shiftKey ? NUDGE.big : NUDGE.step
  if (arrow) return () => actions.nudge(arrow[0] * distance, arrow[1] * distance, e.repeat)
  if (!document.activeElement?.matches('.stage')) return
  if (e.key === 'Tab') return () => actions.selectNext(e.shiftKey ? -1 : 1)
  const el = sel.length === 1 ? elOf(slide(), sel[0]) : undefined
  if (e.key === 'Enter' && el?.type === 'text') return () => startEdit(el.id)
}

function onKeyDown(e: KeyboardEvent) {
  if (e.isComposing) return
  if (get().editing) {
    if (e.key !== 'Escape') return
    e.preventDefault()
    finishEdit()
    document.querySelector<HTMLElement>('.stage')?.focus()
    return
  }
  if (isTyping(e.target)) return
  const ctrl = e.ctrlKey || e.metaKey
  const run = ctrl ? WITH_CTRL[e.code] : isField(e.target) ? undefined : plainShortcut(e)
  if (!run) return
  e.preventDefault()
  run(e)
}
function onCopy(e: ClipboardEvent) {
  if (isTyping(e.target) || get().editing || !get().sel.length) return
  e.preventDefault()
  actions.copySelection()
  e.clipboardData?.setData(CLIP_TYPE, '1')
  if (e.type === 'cut') actions.remove()
}
function onPaste(e: ClipboardEvent) {
  const data = e.clipboardData
  if (isTyping(e.target) || get().editing || !data) return
  e.preventDefault()
  const image = [...data.files].find(f => f.type.startsWith('image/'))
  if (data.types.includes(CLIP_TYPE)) actions.pasteSelection()
  else if (image) void actions.placeImage(image)
  else actions.pasteText(data.getData('text/plain'))
}

export function useKeys(active: boolean) {
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('keydown', onKeyDown, { signal })
    document.addEventListener('copy', onCopy, { signal })
    document.addEventListener('cut', onCopy, { signal })
    document.addEventListener('paste', onPaste, { signal })
    return () => controller.abort()
  }, [active])
}
