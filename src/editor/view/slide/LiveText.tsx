/** 편집 화면의 글자: 차지하는 크기를 재고, 두 번 누르면 그 자리에서 고친다 */
import { useLayoutEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import type { TextEl } from '../../model/types'
import { bindDraft, endTrial, openAt, redo, setMeasure, touchDraft, undo, useEditor } from '../../store'
import { closeEditor, draft, escape, openEditor, record, textStyle, travelText, withMarks } from '../../richtext'

export interface Caret {
  x: number
  y: number
}
/** 줄 끝에서 커서가 보이도록 남기는 폭 */
const CARET_ROOM = 2
/** 빈 글자도 고를 수 있게 하는 최소 폭(글자 크기에 대한 비율) */
const MIN_WIDTH = 0.3

function measureText(box: HTMLElement, el: TextEl, editing: boolean) {
  const page = box.closest<HTMLElement>('[data-slide]')!
  const scale = page.getBoundingClientRect().width / Number(page.dataset.w)
  const origin = box.parentElement!.getBoundingClientRect()
  const outer = box.getBoundingClientRect()
  const inner = box.firstElementChild!.getBoundingClientRect()
  const text = inner.width > 0 ? inner : outer
  // 줄 끝을 고르면 브라우저가 바탕을 조금 더 칠한다. 테두리 밖으로 나오지 않게 자른다
  const cut = (gap: number) => `${gap / scale - CARET_ROOM}px`
  box.style.clipPath =
    editing && inner.width > 0
      ? `inset(-1em ${cut(outer.right - inner.right)} -1em ${cut(inner.left - outer.left)})`
      : ''
  setMeasure(el.id, {
    x: (text.left - origin.left) / scale,
    y: (outer.top - origin.top) / scale,
    w: Math.max(text.width / scale, el.fs * MIN_WIDTH),
    h: outer.height / scale
  })
}

export function LiveText({ el, editing, caret }: { el: TextEl; editing: boolean; caret: Caret | null }) {
  const box = useRef<HTMLDivElement>(null)
  const measure = () => measureText(box.current!, el, editing)
  useLayoutEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box.current!)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  })
  return (
    <div ref={box} style={textStyle(el)}>
      {editing ? (
        <TextEditor html={el.html} caret={caret} onChange={measure} />
      ) : (
        <span dangerouslySetInnerHTML={{ __html: withMarks(el.html) }} />
      )}
    </div>
  )
}

function TextEditor(props: { html: string; caret: Caret | null; onChange: () => void }) {
  const session = useEditor(state => state.session)
  return <EditorSpan key={session} {...props} />
}

/** 내용은 처음 열 때 한 번만 넣고, 고치는 동안에는 React가 다시 그리지 않는다 */
function EditorSpan({ html, caret, onChange }: { html: string; caret: Caret | null; onChange: () => void }) {
  const span = useRef<HTMLSpanElement>(null)
  const opened = useRef({ html, caret })
  useLayoutEffect(() => {
    const node = span.current!
    openEditor(node, opened.current.html, openAt(), opened.current.caret)
    bindDraft(draft)
    // React는 inputType을 주지 않아 브라우저 이벤트를 직접 듣는다. Enter는 항상 줄 바꿈 하나, 되돌리기는 이 칸의 기록을 쓴다
    const onBeforeInput = (e: InputEvent) => {
      if (e.inputType === 'insertParagraph') {
        e.preventDefault()
        document.execCommand('insertLineBreak')
      } else if (/^(history|format)/.test(e.inputType)) e.preventDefault()
    }
    node.addEventListener('beforeinput', onBeforeInput)
    return () => {
      node.removeEventListener('beforeinput', onBeforeInput)
      closeEditor(node)
    }
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    endTrial()
    if (!(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return
    const back = e.code === 'KeyZ' && !e.shiftKey
    const forth = e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey)
    if (!back && !forth) return
    e.preventDefault()
    e.stopPropagation()
    // 이 칸에서 바꾼 것을 다 되돌렸으면 슬라이드의 되돌리기로 이어진다
    if (travelText(back ? -1 : 1)) changed()
    else (back ? undo : redo)()
  }
  const changed = () => {
    onChange()
    touchDraft()
  }
  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault()
    e.stopPropagation()
    document.execCommand('insertHTML', false, escape(e.clipboardData.getData('text/plain')))
  }
  return (
    <span
      ref={span}
      data-editing
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-label="글 수정"
      onInput={() => {
        record(true)
        changed()
      }}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      onDrop={e => e.preventDefault()}
    />
  )
}
