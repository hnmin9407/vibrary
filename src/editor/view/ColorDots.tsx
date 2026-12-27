import type { CSSProperties } from 'react'
import { mainsOf, type Theme } from '../model/theme'
import { colorName } from './color/swatches'

interface ColorDotsProps {
  theme: Theme
  show: (main: string) => void
}
/** 정한 색이 여럿이면 하나씩 눌러 모든 슬라이드를 그 색으로 본다 */
export function ColorDots({ theme, show }: ColorDotsProps) {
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
          onClick={() => show(main)}
        />
      ))}
    </div>
  )
}
