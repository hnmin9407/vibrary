/** 레이아웃 고르기: 새 슬라이드로 넣거나, 지금 슬라이드의 모양을 바꾼다 */
import { useState, type MouseEvent } from 'react'
import { Star, X } from 'lucide-react'
import { toggleFavorite, useOpenClient } from '../../../library/open'
import { arranged } from '../../model/layout'
import { MOODS } from '../../model/theme/moods'
import type { Slide } from '../../model/types'
import { useTheme, useSlide } from '../../store'
import { addLayout, applyLayout, newSlide, openPane, relaidSlide } from '../../actions'
import { IconButton, PaneHead } from '../fields'
import { Section } from '../Section'
import { groupsFor } from '../layoutGroups'
import { LayoutGlyph } from '../LayoutGlyph'
import { InsertHead } from './InsertHead'
import { LayoutPreview, type PreviewAt } from './LayoutPreview'
import { Tile } from './Tile'

interface LayoutListProps {
  current?: string
  pick: (id: string) => void
  /** 고르면 될 모습 */
  preview: (id: string) => Slide
}
function LayoutList({ current, pick, preview }: LayoutListProps) {
  const mood = MOODS[useTheme().mood]
  const client = useOpenClient()
  const [at, setAt] = useState<PreviewAt | null>(null)
  const show = (id: string, e: MouseEvent) => {
    const x = e.currentTarget.closest('.left')!.getBoundingClientRect().right
    const y = e.currentTarget.getBoundingClientRect().top
    setAt(last => ({ id, before: last?.id === id ? last.before : last?.id, x, y, on: true }))
  }
  const hide = () => setAt(last => last && { ...last, on: false })
  return (
    <>
      {groupsFor(client.favorites).map(({ name, layouts }) => (
        <Section key={name} title={name}>
          <div className="tiles two">
            {layouts.map(({ id }) => (
              <div key={id} className="starred">
                <Tile
                  name={arranged(id, mood).name}
                  on={id === current}
                  onMouseEnter={e => show(id, e)}
                  onMouseLeave={hide}
                  onClick={() => {
                    hide()
                    pick(id)
                  }}
                >
                  <LayoutGlyph id={id} />
                </Tile>
                <IconButton
                  label="즐겨찾기"
                  on={client.favorites.includes(id)}
                  onClick={() => toggleFavorite(client.id, id)}
                >
                  <Star size={14} />
                </IconButton>
              </div>
            ))}
          </div>
        </Section>
      ))}
      {at && <LayoutPreview at={at} preview={preview} onGone={() => setAt(null)} />}
    </>
  )
}

export const AddSlidePanel = () => (
  <>
    <InsertHead />
    <div className="scroll">
      <LayoutList pick={addLayout} preview={newSlide} />
    </div>
  </>
)

export function ChangeLayoutPanel() {
  const { layout } = useSlide()
  return (
    <>
      <PaneHead title="레이아웃 바꾸기">
        <IconButton label="닫기" onClick={() => openPane('layers')}>
          <X size={16} />
        </IconButton>
      </PaneHead>
      <div className="scroll">
        <LayoutList current={layout.id} pick={applyLayout} preview={relaidSlide} />
      </div>
    </>
  )
}
