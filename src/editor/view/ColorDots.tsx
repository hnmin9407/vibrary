import type { CSSProperties } from 'react'
import { showMain } from '../actions'
import { mainsOf } from '../model/theme'
import { useEditor } from '../store'
import { colorName } from './color/swatches'

/** 정한 색이 여럿이면 하나씩 눌러 모든 슬라이드를 그 색으로 본다 */
export function ColorDots() {
  const theme = useEditor(s => s.doc.theme)
  const mains = mainsOf(theme)
  if (mains.length < 2) return null
  return (
    <div className="color-dots" role="group" aria-label="색">
      {mains.map((main, i) => (
        <button
          key={i}
          aria-label={`색 ${i + 1}`}
          data-tip={colorName(main)}
          aria-pressed={main === theme.main}
          style={{ '--fill': main } as CSSProperties}
          onClick={() => showMain(main)}
        />
      ))}
    </div>
  )
}
