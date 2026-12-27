/** 레이아웃마다 새 슬라이드의 모습을 그려 보이고 고르게 한다 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { X } from 'lucide-react'
import { useOpenClient } from '../../../library/open'
import { addLayout, newSlide } from '../../actions'
import { arranged, LAYOUTS } from '../../model/layout'
import { MOODS } from '../../model/theme/moods'
import { useEditor } from '../../store'
import { IconButton, PaneHead } from '../fields'
import { groupsFor } from '../layoutGroups'
import { SlideView } from '../slide/SlideView'
import { useLeaving } from '../useLeaving'

const TILE_WIDTH = 248

interface LayoutPopupProps {
  box: RefObject<HTMLDivElement | null>
  close: () => void
}
export function LayoutPopup({ box, close }: LayoutPopupProps) {
  const back = useRef<HTMLDivElement>(null)
  useLeaving(back)
  useEffect(() => box.current!.focus(), [box])
  return (
    <div className="popup-back" ref={back}>
      {/* 뒤의 편집 화면이 글쇠를 받지 않게 한다 */}
      <div
        className="popup"
        role="dialog"
        aria-modal
        aria-label="슬라이드 추가"
        tabIndex={-1}
        ref={box}
        onKeyDown={e => e.stopPropagation()}
      >
        <PaneHead title="슬라이드 추가">
          <IconButton label="닫기" onClick={close}>
            <X size={16} />
          </IconButton>
        </PaneHead>
        <LayoutGroups close={close} />
      </div>
    </div>
  )
}

/** 왼쪽에서 고른 묶음만 보인다. null이면 모두 */
function LayoutGroups({ close }: { close: () => void }) {
  const { theme, w, h } = useEditor(s => s.doc)
  const { favorites } = useOpenClient()
  const groups = useMemo(
    () =>
      groupsFor(favorites).map(({ name, layouts }) => ({
        name,
        layouts: layouts.map(({ id }) => ({ id, name: arranged(id, MOODS[theme.mood]).name, slide: newSlide(id) }))
      })),
    [favorites, theme]
  )
  const [shown, setShown] = useState<string | null>(null)
  const add = (id: string) => {
    close()
    void addLayout(id)
  }
  return (
    <div className="layout-groups">
      <nav className="side-list" aria-label="묶음">
        <button aria-pressed={!shown} onClick={() => setShown(null)}>
          <span>전체보기</span>
          <em>{LAYOUTS.length}</em>
        </button>
        {groups.map(({ name, layouts }) => (
          <button key={name} aria-pressed={shown === name} onClick={() => setShown(name)}>
            <span>{name}</span>
            <em>{layouts.length}</em>
          </button>
        ))}
      </nav>
      <div className="scroll" key={shown} style={{ '--tile': `${TILE_WIDTH}px`, '--ratio': w / h } as CSSProperties}>
        {groups
          .filter(({ name }) => !shown || name === shown)
          .map(({ name, layouts }) => (
            <section key={name}>
              {!shown && <h3>{name}</h3>}
              <div className="layout-tiles">
                {layouts.map(({ id, name, slide }) => (
                  <button key={id} className="tile drawn" onClick={() => add(id)}>
                    <i>
                      <SlideView slide={slide} theme={theme} w={w} h={h} scale={TILE_WIDTH / w} />
                    </i>
                    {name}
                  </button>
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  )
}
