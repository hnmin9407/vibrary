import { useLayoutEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react'
import { STAGE_ROOM, ZOOM } from '../../config'
import { clamp, pageOf } from '../../model/geometry'
import { slide, useEditor, useSlide } from '../../store'
import { placeImage } from '../../actions'
import { ContextMenu, type MenuAt } from '../ContextMenu'
import { SlideView } from '../slide/SlideView'
import { Drawings } from '../../../imaging/view/Drawings'
import { Overlay } from './Overlay'
import { candidates } from './picking'
import { usePhotoWheel } from './usePhotoWheel'
import { usePointer } from './usePointer'

/** zoom이 null이면 화면에 맞춘다. 맞춘 배율은 onFit으로 알린다 */
export function Stage({ zoom, onFit }: { zoom: number | null; onFit: (scale: number) => void }) {
  const area = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const s = useSlide()
  const doc = useEditor(state => state.doc)
  const { theme } = doc
  const { w, h } = pageOf(doc, s)
  const editing = useEditor(state => state.editing)
  const framing = useEditor(state => state.framing)
  const [fit, setFit] = useState(ZOOM.fitMax)
  const [menu, setMenu] = useState<MenuAt | null>(null)
  const [dropping, setDropping] = useState(false)
  const scale = zoom ?? fit
  const pointer = usePointer(area, page, scale)
  usePhotoWheel(area, pointer)

  useLayoutEffect(() => {
    const box = area.current!
    const update = () => {
      const room = Math.min((box.clientWidth - STAGE_ROOM.w) / w, (box.clientHeight - STAGE_ROOM.h) / h)
      const next = clamp(room, ZOOM.min, ZOOM.fitMax)
      setFit(next)
      onFit(next)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    return () => observer.disconnect()
  }, [w, h, onFit])

  const openMenu = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-editing]')) return
    e.preventDefault()
    setMenu({ x: e.clientX, y: e.clientY, under: candidates(slide(), pointer.hitsAt(e)) })
  }
  const onDragOver = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    setDropping(true)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDropping(false)
    const file = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'))
    if (!file) return
    const [top] = pointer.hitsAt(e)
    void placeImage(file, { replace: top?.type === 'image' ? top.id : undefined, at: pointer.toSlide(e) })
  }

  return (
    <div
      ref={area}
      className={['stage', dropping && 'drop', framing && 'framing'].filter(Boolean).join(' ')}
      tabIndex={0}
      aria-label="슬라이드 편집 영역"
      {...pointer.handlers}
      onContextMenu={openMenu}
      onDragOver={onDragOver}
      onDragLeave={() => setDropping(false)}
      onDrop={onDrop}
    >
      <div className="page" ref={page} style={{ width: w * scale, height: h * scale }}>
        <SlideView slide={s} theme={theme} w={w} h={h} scale={scale} live editing={editing} caret={pointer.caret} />
        <Drawings slide={s} scale={scale} />
        <Overlay scale={scale} />
      </div>
      {menu && <ContextMenu at={menu} close={() => setMenu(null)} />}
    </div>
  )
}
