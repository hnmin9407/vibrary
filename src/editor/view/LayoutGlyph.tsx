import { useMemo } from 'react'
import { BLANK } from '../model/layout'
import { MOODS } from '../model/theme/moods'
import { useTheme } from '../store'
import { gridGlyph } from './gridGlyph'
import { LAYOUT_GLYPHS } from './layoutGlyphs'

export function LayoutGlyph({ id }: { id: string }) {
  const { mood } = useTheme()
  const { card, photo, line } = useMemo(
    () => (MOODS[mood].arrangement === 'grid' && id !== BLANK.id ? gridGlyph(id, mood) : LAYOUT_GLYPHS[id]),
    [id, mood]
  )
  return (
    <svg className="glyph" viewBox="0 0 36 36" aria-hidden="true">
      <path className="card-fill" d={card} />
      <path className="photo-fill" d={photo} />
      <path d={line} />
    </svg>
  )
}
