/** 작업의 첫 슬라이드. 보이는 곳에 왔을 때 사진을 읽어 그린다 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Doc } from '../../editor/model/types'
import { SlideView } from '../../editor/view/slide/SlideView'
import { useWidth } from '../../editor/view/useWidth'
import { openCover } from '../store'

export function Cover({ doc }: { doc: Doc }) {
  const box = useRef<HTMLSpanElement>(null)
  const [drawn, setDrawn] = useState<Doc | null>(null)
  const width = useWidth(box)
  useEffect(() => {
    let live = true
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      void openCover(doc).then(cover => {
        if (live) setDrawn(cover)
      })
    })
    observer.observe(box.current!)
    return () => {
      live = false
      observer.disconnect()
    }
  }, [doc])
  return (
    <span className="cover" ref={box} style={{ '--ratio': doc.w / doc.h } as CSSProperties}>
      {drawn && (
        <SlideView slide={drawn.slides[0]} theme={drawn.theme} w={drawn.w} h={drawn.h} scale={width / drawn.w} />
      )}
    </span>
  )
}
