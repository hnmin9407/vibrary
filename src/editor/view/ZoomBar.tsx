import { Minus, Plus } from 'lucide-react'
import { ZOOM } from '../config'
import { clamp } from '../model/geometry'
import { IconButton } from './fields'

export interface ZoomBarProps {
  scale: number
  /** null이면 화면에 맞춘 상태 */
  zoom: number | null
  setZoom: (z: number | null) => void
}
export function ZoomBar({ scale, zoom, setZoom }: ZoomBarProps) {
  const zoomBy = (by: number) => setZoom(clamp(Math.round((scale + by) / ZOOM.step) * ZOOM.step, ZOOM.min, ZOOM.max))
  return (
    <div className="zoom">
      <IconButton label="작게 보기" disabled={scale <= ZOOM.min} onClick={() => zoomBy(-ZOOM.step)}>
        <Minus size={15} />
      </IconButton>
      <button aria-label="화면에 맞추기" aria-pressed={zoom == null} onClick={() => setZoom(null)}>
        {Math.round(scale * 100)}%
      </button>
      <IconButton label="크게 보기" disabled={scale >= ZOOM.max} onClick={() => zoomBy(ZOOM.step)}>
        <Plus size={15} />
      </IconButton>
    </div>
  )
}
