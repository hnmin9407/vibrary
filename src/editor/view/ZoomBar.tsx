import { Minus, Plus } from 'lucide-react'
import { clamp } from '../model/geometry'
import { IconButton } from './fields'

export interface ZoomBarProps {
  range: { min: number; max: number; step: number }
  /** 가운데 단추의 이름. 누르면 처음 크기로 돌아간다 */
  home: string
  scale: number
  /** null이면 처음 크기 */
  zoom: number | null
  setZoom: (z: number | null) => void
}
export function ZoomBar({ range: { min, max, step }, home, scale, zoom, setZoom }: ZoomBarProps) {
  const zoomBy = (by: number) => setZoom(clamp(Math.round((scale + by) / step) * step, min, max))
  return (
    <div className="zoom">
      <IconButton label="작게 보기" disabled={scale <= min} onClick={() => zoomBy(-step)}>
        <Minus size={15} />
      </IconButton>
      <button aria-label={home} aria-pressed={zoom == null} onClick={() => setZoom(null)}>
        {Math.round(scale * 100)}%
      </button>
      <IconButton label="크게 보기" disabled={scale >= max} onClick={() => zoomBy(step)}>
        <Plus size={15} />
      </IconButton>
    </div>
  )
}
