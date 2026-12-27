/** 마우스 누르기를 선택, 글 수정, 끌기로 나눈다 */
import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { POINTER } from '../../config'
import type { El } from '../../model/types'
import type { Handle } from '../../model/geometry'
import { elOf, pickOrder, type Unit } from '../../model/groups'
import { cancel, finishEdit, get, select, slide, startEdit, startFraming, toast, ui } from '../../store'
import { movable, pickFile } from '../../actions'
import {
  copyGesture,
  frameGesture,
  lineEndGesture,
  marqueeGesture,
  moveGesture,
  resizeGesture,
  type Gesture,
  type Input
} from './gestures'
import { candidates, distance, hitsAt, isEditable, isSelected, photoIn, type Point } from './picking'

/** 눌렀지만 아직 끌지 않은 상태 */
interface Press {
  screen: Point
  start: Point
  hits: Unit[]
  /** 이미 고른 것을 같은 자리에서 다시 눌렀다 */
  again: boolean
  /** 두 번 눌러 고칠 글자나 사진 */
  edit: Unit | null
  /** 칸 안에서 위치와 크기를 맞출 사진 */
  photo: Unit | null
}
interface Click extends Point {
  time: number
}

const screenPoint = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY })
const inEditor = (target: EventTarget) => (target as HTMLElement).closest('[data-editing]')

/** 손잡이를 눌렀으면 그 끌기를 시작한다 */
function grabHandle(e: PointerEvent, start: Point): Gesture | null {
  const { handle, end } = (e.target as HTMLElement).dataset
  const { sel } = get()
  if (!sel.length) return null
  if (handle) return resizeGesture(movable(slide(), sel), handle as Handle, start)
  return end ? lineEndGesture(sel[0], end as 'start' | 'end', start) : null
}

export function usePointer(
  area: RefObject<HTMLDivElement | null>,
  page: RefObject<HTMLDivElement | null>,
  scale: number
) {
  const [caret, setCaret] = useState<Point | null>(null)
  const press = useRef<Press | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const lastClick = useRef<Click | null>(null)
  const nextPick = useRef(0)

  const toSlide = (e: { clientX: number; clientY: number }): Point => {
    const r = page.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }
  }
  /** 사진 파일의 원래 크기 */
  const naturalSize = (id: string) => {
    const { naturalWidth: w, naturalHeight: h } = page.current!.querySelector<HTMLImageElement>(
      `[data-el="${id}"] img`
    )!
    return { w, h }
  }
  const slop = POINTER.hitSlop / scale
  const inputAt = (e: PointerEvent | WheelEvent): Input => ({
    ...toSlide(e),
    shift: e.shiftKey,
    free: e.ctrlKey || e.metaKey,
    near: POINTER.snap / scale
  })

  const stop = useCallback(() => {
    press.current = null
    gesture.current = null
    cancel()
    ui({ marquee: null })
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !gesture.current) return
      e.stopImmediatePropagation()
      stop()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [stop])

  const pressSlide = (e: PointerEvent, start: Point, els: El[], hits: Unit[], wasEditing: boolean) => {
    const { sel } = get()
    const s = slide()
    const screen = screenPoint(e)
    const now = performance.now()
    const last = lastClick.current
    const same = !!last && !wasEditing && distance(screen, last) < POINTER.sameSpot
    const double = same && now - last.time < POINTER.doubleMs
    lastClick.current = { ...screen, time: now }

    if (!hits.length) {
      if (!e.shiftKey) select([])
      gesture.current = marqueeGesture(start, e.shiftKey ? sel : [])
      return
    }
    if (e.shiftKey) {
      const on = hits.find(h => sel.includes(h))
      select(on ? sel.filter(u => u !== on) : [...sel, hits[0]])
      lastClick.current = null
      press.current = { screen, start, hits: [], again: false, edit: null, photo: null }
      return
    }
    const keep = isSelected(s, els, hits)
    const target = double ? (els.find(o => sel.includes(o.id)) ?? els[0]) : null
    if (!keep) select([hits[0]])
    press.current = {
      screen,
      start,
      hits,
      again: same && keep,
      edit: target && isEditable(target) ? target.id : null,
      photo: photoIn(els)?.id ?? null
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    const box = area.current!
    const r = box.getBoundingClientRect()
    const onScrollbar = e.clientX - r.left > box.clientWidth || e.clientY - r.top > box.clientHeight
    if (inEditor(e.target) || onScrollbar) return
    clearTimeout(nextPick.current)
    box.focus({ preventScroll: true })
    if (press.current || gesture.current) return
    const wasEditing = !!get().editing
    finishEdit()
    const start = toSlide(e)
    const els = hitsAt(slide(), start, slop)
    const { framing } = get()
    if (e.button === 0 && framing && els.some(o => o.id === framing)) {
      box.setPointerCapture(e.pointerId)
      gesture.current = frameGesture(framing, naturalSize(framing), start)
      return
    }
    const hits = candidates(slide(), els)
    if (e.button === 2) {
      if (!hits.some(h => get().sel.includes(h))) select(hits.slice(0, 1))
      lastClick.current = null
    }
    if (e.button !== 0) return
    box.setPointerCapture(e.pointerId)
    gesture.current = grabHandle(e, start)
    if (!gesture.current) pressSlide(e, start, els, hits, wasEditing)
  }

  const hover = (e: PointerEvent) => {
    if (e.buttons) return
    // 손잡이 위에서는 그 밑에 겹친 요소를 표시하지 않는다
    const onHandle = (e.target as Element).matches('.hd')
    const [top] = onHandle ? [] : hitsAt(slide(), toSlide(e), slop)
    const unit = top ? pickOrder(slide(), top)[0] : null
    if (unit !== get().hover) ui({ hover: unit })
  }

  const release = () => {
    press.current = null
    lastClick.current = null
    ui({ hover: null })
  }
  /** 칸은 두고 안의 사진을 맞추기 시작한다 */
  const startFrame = (photo: Unit, start: Point) => {
    release()
    select([photo], true)
    gesture.current = frameGesture(photo, naturalSize(photo), start)
  }
  /** 누른 것을 끌기 시작한다. 잠겨 있으면 사진만 움직인다 */
  const startDrag = (p: Press, copy: boolean) => {
    release()
    const units = movable(slide(), get().sel)
    if (units.length) gesture.current = (copy ? copyGesture : moveGesture)(units, p.start)
    else if (p.photo) startFrame(p.photo, p.start)
    else toast('잠긴 요소')
  }
  const onPointerMove = (e: PointerEvent) => {
    const p = press.current
    if (p) {
      if (distance(screenPoint(e), p.screen) < POINTER.dragStart) return
      startDrag(p, e.altKey)
    }
    if (gesture.current) gesture.current.move(inputAt(e))
    else hover(e)
  }
  /** 누르고 있는 사진 */
  const heldPhoto = () => {
    const p = press.current
    if (p?.photo) startFrame(p.photo, p.start)
    return gesture.current?.photo
  }

  /** 끌지 않고 뗐다: 글 수정, 새로 고르기, 아래 요소 고르기 */
  const click = (p: Press) => {
    if (p.edit) {
      lastClick.current = null
      const el = elOf(slide(), p.edit)
      if (el?.type === 'image') return el.src ? startFraming(el.id) : pickFile({ replace: el.id })
      setCaret(p.screen)
      return startEdit(p.edit)
    }
    if (!p.hits.length) return
    if (!p.again) return select([p.hits[0]])
    const pickNext = () => {
      const i = p.hits.findIndex(h => get().sel.includes(h))
      select([p.hits[(i + 1) % p.hits.length]], true)
    }
    // 글자와 사진은 두 번 누르기일 수 있으므로 기다렸다가 다음 것을 고른다
    const { sel } = get()
    const mayEdit = sel.length === 1 && isEditable(elOf(slide(), sel[0]))
    nextPick.current = window.setTimeout(pickNext, mayEdit ? POINTER.pickNextMs : 0)
  }

  const onPointerUp = () => {
    const p = press.current
    const g = gesture.current
    press.current = null
    gesture.current = null
    if (p) click(p)
    g?.end()
  }

  return {
    caret,
    hitsAt: (e: { clientX: number; clientY: number }) => hitsAt(slide(), toSlide(e), slop),
    toSlide,
    inputAt,
    heldPhoto,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: stop,
      onPointerLeave: () => {
        if (!gesture.current) ui({ hover: null })
      },
      onMouseDown: (e: React.MouseEvent) => {
        if (!inEditor(e.target)) e.preventDefault()
      }
    }
  }
}
