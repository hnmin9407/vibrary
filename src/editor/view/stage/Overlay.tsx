/** 선택 테두리, 손잡이, 안내선. 슬라이드 위에 겹쳐 그린다 */
import type { LineEl, Rect } from '../../model/types'
import { union, type Handle } from '../../model/geometry'
import { elOf, leavesOf, unitBounds } from '../../model/groups'
import type { Guide } from '../../model/snap'
import { measure, useEditor, useMeasureTick, useSlide } from '../../store'
import { unitLocked } from '../../actions'
import { handlesFor } from './picking'

/** 이보다 작은 요소에는 모서리 손잡이만 보인다(화면 px) */
const SMALL = 26

export function Overlay({ scale }: { scale: number }) {
  useMeasureTick()
  const s = useSlide()
  const { sel, hover, guides, marquee, editing, framing } = useEditor(state => state)
  const visible = sel.filter(u => leavesOf(s, [u]).length)
  const el = visible.length === 1 ? elOf(s, visible[0]) : undefined
  const locked = visible.some(u => unitLocked(s, u))
  const all = visible.length ? union(visible.map(u => unitBounds(s, u, measure))) : null
  const place = (r: Rect, pad = 0) => ({
    left: r.x * scale - pad,
    top: r.y * scale - pad,
    width: r.w * scale + pad * 2,
    height: r.h * scale + pad * 2
  })
  const showHover = hover && !sel.includes(hover) && leavesOf(s, [hover]).length > 0
  const frame = ['sel', editing && 'editing', framing && 'framing'].filter(Boolean).join(' ')
  return (
    <div className="overlay">
      {showHover && <div className="hov" style={place(unitBounds(s, hover, measure), 1)} />}
      {visible.map(u => (
        <div
          key={u}
          className={s.groups[u] ? `${frame} group` : frame}
          style={place(unitBounds(s, u, measure), el?.type === 'line' ? 4 : 1)}
        />
      ))}
      {visible.length > 1 && all && <div className="sel multi" style={place(all, 3)} />}
      {all &&
        !editing &&
        !framing &&
        !locked &&
        (el?.type === 'line' ? (
          <LineEnds line={el} scale={scale} />
        ) : (
          <Handles box={all} handles={handlesFor(s, visible)} scale={scale} all={el?.type === 'text'} />
        ))}
      {guides.map((g, i) => (
        <div key={i} className="guide" style={guideStyle(g, scale)} />
      ))}
      {marquee && <div className="marquee" style={place(marquee)} />}
    </div>
  )
}

const guideStyle = ({ axis, at, from, to }: Guide, k: number) =>
  axis === 'x'
    ? { left: at * k, top: from * k, width: 1, height: (to - from) * k }
    : { left: from * k, top: at * k, width: (to - from) * k, height: 1 }

const LineEnds = ({ line, scale }: { line: LineEl; scale: number }) => (
  <>
    <i data-end="start" className="hd" style={{ left: line.x * scale, top: line.y * scale, cursor: 'move' }} />
    <i
      data-end="end"
      className="hd"
      style={{ left: (line.x + line.w) * scale, top: (line.y + line.h) * scale, cursor: 'move' }}
    />
  </>
)

function Handles({ box, handles, scale, all }: { box: Rect; handles: Handle[]; scale: number; all: boolean }) {
  const small = Math.min(box.w, box.h) * scale < SMALL
  const along = (h: Handle, before: string, after: string) => (h.includes(before) ? 0 : h.includes(after) ? 1 : 0.5)
  return handles
    .filter(h => all || !small || h.length === 2)
    .map(h => (
      <i
        key={h}
        data-handle={h}
        className={h.length === 1 ? 'hd edge' : 'hd'}
        style={{
          left: (box.x + box.w * along(h, 'w', 'e')) * scale,
          top: (box.y + box.h * along(h, 'n', 's')) * scale,
          cursor: `${h}-resize`
        }}
      />
    ))
}
