/**
 * 끌기 동작들. 각 동작은 시작할 때의 슬라이드를 기억하고, 움직일 때마다 거기서부터 다시 계산한다.
 * 화면이나 이벤트를 모르므로 새 동작을 더할 때 이 파일에 함수 하나를 추가하면 된다.
 */
import { PHOTO_CENTER, POINTER } from '../../config'
import type { ImageEl, Rect, Slide } from '../../model/types'
import { bounds, clamp, intersects, resizeRect, union, type Handle, type Size } from '../../model/geometry'
import { isFixed, pictureSize } from '../../model/photoFit'
import { elOf, keepsRatio, leavesOf, normalize, pickOrder, unitBounds, type Unit } from '../../model/groups'
import * as ops from '../../model/ops'
import { snapEdge, snapMove, type Guide } from '../../model/snap'
import { cancel, commit, get, measure, preview, requestFit, select, size, slide, ui } from '../../store'
import { collapse, resizeUnits } from '../../actions'
import type { Point } from './picking'

export interface Input extends Point {
  shift: boolean
  /** 누르고 있으면 안내선에 붙지 않는다 */
  free: boolean
  /** 안내선에 붙는 거리(슬라이드 단위) */
  near: number
}
export interface Gesture {
  move: (at: Input) => void
  end: () => void
  /** 칸 안에서 끄는 중인 사진. 손을 떼지 않고 크기를 바꿀 수 있다 */
  photo?: { zoom: () => number | undefined; setZoom: (to: number, at: Input) => void }
}

const page = (): Rect => ({ x: 0, y: 0, ...size() })
const boxOf = (s: Slide, us: Unit[]) => union(us.map(u => unitBounds(s, u, measure)))
/** 안내선이 붙을 다른 요소들 */
function othersOf(s: Slide, us: Unit[]): Rect[] {
  const mine = new Set(leavesOf(s, us).map(e => e.id))
  return s.els.filter(e => !mine.has(e.id) && !e.hidden).map(e => bounds(e, measure))
}
/** 미리 보인 결과를 확정한다. 바뀐 것이 없으면 시작 전으로 돌린다 */
function finish(from: Slide, sel?: Unit[]) {
  if (slide() === from) cancel()
  else commit(slide(), { sel })
}

function dragging(from: Slide, units: Unit[], box: Rect, others: Rect[], start: Point, sel?: Unit[]): Gesture {
  return {
    move(at) {
      let dx = at.x - start.x
      let dy = at.y - start.y
      // Shift: 가로나 세로로만
      const lock = at.shift ? (Math.abs(dx) > Math.abs(dy) ? 'y' : 'x') : null
      if (lock === 'x') dx = 0
      if (lock === 'y') dy = 0
      let shift = ops.limitMove(box, dx, dy, size())
      let guides: Guide[] = []
      if (!at.free) {
        const moved = { ...box, x: box.x + shift.dx, y: box.y + shift.dy }
        const snap = snapMove(moved, others, page(), at.near, lock)
        shift = ops.limitMove(box, shift.dx + snap.dx, shift.dy + snap.dy, size())
        guides = snap.guides
      }
      preview(ops.shift(from, units, shift.dx, shift.dy), guides)
    },
    end: () => finish(from, sel)
  }
}
export function moveGesture(units: Unit[], start: Point): Gesture {
  const from = slide()
  return dragging(from, units, boxOf(from, units), othersOf(from, units), start)
}
/** 원본은 두고 복제본을 끈다 */
export function copyGesture(units: Unit[], start: Point): Gesture {
  const from = slide()
  const copy = ops.duplicate(from, units, measure, size(), 0)
  return dragging(copy.slide, copy.units, boxOf(from, units), othersOf(from, []), start, copy.units)
}

export function resizeGesture(units: Unit[], handle: Handle, start: Point): Gesture {
  const from = slide()
  const box = boxOf(from, units)
  const others = othersOf(from, units)
  const corner = handle.length === 2
  const has = (side: string) => handle.includes(side)
  const edgeX = (r: Rect) => (has('e') ? r.x + r.w : r.x)
  const edgeY = (r: Rect) => (has('s') ? r.y + r.h : r.y)
  return {
    move(at) {
      const keep = corner && (keepsRatio(from, units) || elOf(from, units[0])?.type === 'text' || at.shift)
      const to = (dx: number, dy: number) => resizeRect(box, handle, dx, dy, keep, size(), POINTER.minResize)
      let next = to(at.x - start.x, at.y - start.y)
      let guides: Guide[] = []
      if (!at.free) {
        const edge = {
          x: has('e') || has('w') ? edgeX(next) : undefined,
          y: has('n') || has('s') ? edgeY(next) : undefined
        }
        const snap = snapEdge(edge, next, others, page(), at.near)
        const dx = edgeX(next) + snap.dx - edgeX(box)
        const dy = edgeY(next) + snap.dy - edgeY(box)
        // 비율을 지킬 때는 한 방향만 붙일 수 있다
        const axis = snap.dx || !snap.dy ? 'x' : 'y'
        if (!keep) next = to(dx, dy)
        else if (snap.dx || snap.dy) next = axis === 'x' ? to(dx, 0) : to(0, dy)
        guides = keep ? snap.guides.filter(g => g.axis === axis) : snap.guides
      }
      preview(resizeUnits(from, units, box, next), guides)
    },
    end() {
      const resized = slide() !== from
      finish(from)
      if (resized) leavesOf(slide(), units).forEach(e => e.type === 'text' && requestFit(e.id))
    }
  }
}

/** 칸은 두고 안의 사진만 끌어 보이는 부분을 맞춘다. 칸의 가운데에 붙는다. natural: 사진 파일의 원래 크기 */
export function frameGesture(id: Unit, natural: Size, start: Point): Gesture {
  const from = slide()
  const photo = elOf(from, id) as ImageEl
  /** 끌기 시작할 때의 사진. 크기를 바꾸면 그 자리에서 새로 잡는다 */
  let grip = { px: photo.px, py: photo.py, zoom: photo.zoom, at: start }
  /** 사진이 칸보다 크거나 작은 만큼이 0~100%가 된다 */
  const place = (position: number, room: number, moved: number, snap: number) => {
    if (isFixed(room)) return { position, centered: false }
    const next = clamp(position + (moved / room) * 100, 0, 100)
    const centered = Math.abs(((next - PHOTO_CENTER) * room) / 100) <= snap
    return { position: centered ? PHOTO_CENTER : next, centered }
  }
  const { x, y, w, h } = photo
  const middle: Record<Guide['axis'], Guide> = {
    x: { axis: 'x', at: x + w / 2, from: y, to: y + h },
    y: { axis: 'y', at: y + h / 2, from: x, to: x + w }
  }
  const move = (at: Input) => {
    const { px, py, zoom } = grip
    const snap = at.free ? 0 : at.near
    const drawn = pictureSize({ ...photo, zoom }, natural)
    const across = place(px, w - drawn.w, at.x - grip.at.x, snap)
    const down = place(py, h - drawn.h, at.y - grip.at.y, snap)
    const guides = [...(across.centered ? [middle.x] : []), ...(down.centered ? [middle.y] : [])]
    preview(ops.patchEl(from, id, { px: across.position, py: down.position, zoom }), guides)
  }
  return {
    move,
    end: () => finish(from),
    photo: {
      zoom: () => grip.zoom,
      setZoom(to, at) {
        const { px, py } = elOf(slide(), id) as ImageEl
        grip = { px, py, zoom: to, at }
        move(at)
      }
    }
  }
}

/** 구분선의 한쪽 끝을 끈다 */
export function lineEndGesture(id: Unit, end: 'start' | 'end', start: Point): Gesture {
  const from = slide()
  const line = elOf(from, id)!
  const others = othersOf(from, [id])
  const a = { x: line.x, y: line.y }
  const b = { x: line.x + line.w, y: line.y + line.h }
  const [moving, fixed] = end === 'end' ? [b, a] : [a, b]
  return {
    move(at) {
      let p = { x: moving.x + at.x - start.x, y: moving.y + at.y - start.y }
      let guides: Guide[] = []
      const flat = Math.abs(p.y - fixed.y) < Math.abs(p.x - fixed.x)
      if (!at.free) {
        const snap = snapEdge(p, { ...p, w: 0, h: 0 }, others, page(), at.near)
        p = { x: p.x + snap.dx, y: p.y + snap.dy }
        guides = snap.guides
      }
      // 거의 수평·수직이면 똑바로 맞춘다. Shift를 누르면 항상 맞춘다
      const almost = Math.min(Math.abs(p.x - fixed.x), Math.abs(p.y - fixed.y)) < at.near
      if (at.shift || (!at.free && almost)) p = flat ? { ...p, y: fixed.y } : { ...p, x: fixed.x }
      const { w, h } = size()
      p = { x: clamp(p.x, 0, w), y: clamp(p.y, 0, h) }
      if (Math.hypot(p.x - fixed.x, p.y - fixed.y) < POINTER.minLine) return
      const [s, e] = end === 'end' ? [fixed, p] : [p, fixed]
      preview(ops.patchEl(from, id, { x: s.x, y: s.y, w: e.x - s.x, h: e.y - s.y }), guides)
    },
    end: () => finish(from)
  }
}

/** 빈 곳에서 끌어 여러 개를 고른다 */
export function marqueeGesture(start: Point, keep: Unit[]): Gesture {
  return {
    move(at) {
      const s = slide()
      const area = {
        x: Math.min(at.x, start.x),
        y: Math.min(at.y, start.y),
        w: Math.abs(at.x - start.x),
        h: Math.abs(at.y - start.y)
      }
      const inside = s.els.filter(e => !e.hidden && intersects(bounds(e, measure), area)).map(e => pickOrder(s, e)[0])
      const next = normalize(s, collapse(s, [...keep, ...inside]))
      ui({ marquee: area })
      if (next.join() !== get().sel.join()) select(next)
    },
    end: () => ui({ marquee: null })
  }
}
