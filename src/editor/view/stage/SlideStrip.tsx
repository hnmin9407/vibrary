/** 편집 영역 아래에 떠 있는 슬라이드 목록 */
import { useDeferredValue, useEffect, useRef, type KeyboardEvent } from 'react'
import { clamp, pageOf } from '../../model/geometry'
import type { Doc, Slide } from '../../model/types'
import { goTo, moveSlide, useEditor } from '../../store'
import { SlideView } from '../slide/SlideView'
import { AddSlide } from './AddSlide'
import { RemoveSlide } from './RemoveSlide'
import { useStripDrag } from './useStripDrag'

const THUMB_HEIGHT = 68

/** Ctrl과 함께 누르면 순서를 바꾸는 글쇠 */
const SHIFTS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

function Thumb({ doc, slide }: { doc: Doc; slide: Slide }) {
  const { w, h } = pageOf(doc, slide)
  return <SlideView slide={slide} theme={doc.theme} w={w} h={h} scale={THUMB_HEIGHT / h} />
}

export function SlideStrip() {
  const doc = useDeferredValue(useEditor(s => s.doc))
  const cur = useEditor(s => s.cur)
  const list = useRef<HTMLOListElement>(null)
  const drag = useStripDrag(list)
  const place = doc.slides.findIndex(s => s.id === cur)
  /** 고르거나, 새로 넣거나, 순서를 바꾸면 보이는 곳까지 목록을 움직인다 */
  useEffect(() => {
    list.current!.children[place]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [place])
  const shift = (e: KeyboardEvent, id: string, index: number) => {
    const by = SHIFTS[e.key]
    if (!by || !e.ctrlKey) return
    e.preventDefault()
    goTo(id)
    moveSlide(id, clamp(index + by, 0, doc.slides.length - 1))
  }
  return (
    <section className="strip" aria-label="슬라이드">
      <ol ref={list} className="slides" {...drag} onWheel={e => (e.currentTarget.scrollLeft += e.deltaY)}>
        {doc.slides.map((s, i) => (
          <li key={s.id} data-id={s.id}>
            <button
              className="th"
              aria-label={`${i + 1}번 슬라이드`}
              aria-current={s.id === cur}
              onClick={() => goTo(s.id)}
              onKeyDown={e => shift(e, s.id, i)}
            >
              <Thumb doc={doc} slide={s} />
              <em>{i + 1}</em>
            </button>
            {doc.slides.length > 1 && <RemoveSlide id={s.id} name={`${i + 1}번 슬라이드`} />}
          </li>
        ))}
      </ol>
      <AddSlide width={(doc.w * THUMB_HEIGHT) / doc.h} height={THUMB_HEIGHT} />
    </section>
  )
}
