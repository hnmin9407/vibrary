/** 마우스가 있는 블록 옆에 나타나는 손잡이. 끌면 블록이 옮겨진다 */
import { useEffect, useState, type RefObject } from 'react'
import type { Editor } from '@tiptap/core'
import { GripVertical } from 'lucide-react'
import { dragBlock, selectBlock } from '../commands'

interface Spot {
  /** 몇 번째 블록인지. 0은 제목이라 옮기지 않는다 */
  index: number
  top: number
}
function spotAt(editor: Editor, y: number): Spot | null {
  const rows = [...editor.view.dom.children].map(el => el.getBoundingClientRect())
  const index = rows.findIndex(({ bottom }) => y <= bottom)
  if (index < 1 || y < rows[index].top) return null
  const { dom } = editor.view
  const top = rows[index].top - dom.getBoundingClientRect().top
  // 종이를 확대하면 화면의 길이와 종이 안의 길이가 다르다
  return { index, top: top / dom.currentCSSZoom }
}

/** area: 종이 바깥의 손잡이까지 마우스가 지나가는 곳 */
export function BlockHandle({ editor, area }: { editor: Editor; area: RefObject<HTMLDivElement | null> }) {
  const [spot, setSpot] = useState<Spot | null>(null)
  useEffect(() => {
    const box = area.current!
    const controller = new AbortController()
    const { signal } = controller
    const follow = (e: MouseEvent) => {
      const next = spotAt(editor, e.clientY)
      // 블록 사이의 틈에서는 앞서 가리킨 블록에 머문다
      if (next) setSpot(now => (now?.index === next.index && now.top === next.top ? now : next))
    }
    const hide = () => setSpot(null)
    box.addEventListener('mousemove', follow, { signal })
    box.addEventListener('mouseleave', hide, { signal })
    editor.on('update', hide)
    return () => {
      controller.abort()
      editor.off('update', hide)
    }
  }, [editor, area])
  if (!spot) return null

  return (
    <button
      type="button"
      className="grip hit"
      aria-label="문단 옮기기"
      draggable
      style={{ top: spot.top }}
      onClick={() => selectBlock(editor.view, spot.index)}
      onDragStart={e => dragBlock(editor.view, spot.index, e.dataTransfer)}
    >
      <GripVertical size={16} />
    </button>
  )
}
