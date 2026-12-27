/** 작업의 첫 슬라이드. 보이는 곳에 왔을 때 사진을 읽어 그린다 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { pageOf } from '../../editor/model/geometry'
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
  const { w, h } = pageOf(doc, doc.slides[0])
  return (
    <span className="cover" ref={box} style={{ '--ratio': w / h } as CSSProperties}>
      {drawn && <SlideView slide={drawn.slides[0]} theme={drawn.theme} w={w} h={h} scale={width / w} />}
    </span>
  )
}
