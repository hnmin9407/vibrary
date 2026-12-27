/** 레이아웃마다 새 슬라이드의 모습을 그려 보이고 고르게 한다 */
import { useMemo, useState, type CSSProperties } from 'react'
import { useOpenClient } from '../../../library/open'
import { addLayout, newSlide } from '../../actions'
import { arranged, LAYOUTS } from '../../model/layout'
import { MOODS } from '../../model/theme/moods'
import { useEditor } from '../../store'
import { groupsFor } from '../layoutGroups'
import { Popup } from '../Popup'
import { SlideView } from '../slide/SlideView'

const TILE_WIDTH = 248

export function LayoutPopup({ close }: { close: () => void }) {
  return (
    <Popup title="슬라이드 추가" close={close}>
      <LayoutGroups close={close} />
    </Popup>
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
