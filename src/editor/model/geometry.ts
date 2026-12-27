import type { Align, Doc, El, Measure, Rect, Slide } from './types'

export interface Size {
  w: number
  h: number
}

/** 슬라이드 한 장의 크기 */
export const pageOf = ({ w, h }: Pick<Doc, 'w' | 'h'>, slide: Pick<Slide, 'h'>): Size => ({ w, h: slide.h ?? h })

export const right = (r: Rect) => r.x + r.w
export const bottom = (r: Rect) => r.y + r.h
export const union = (rs: Rect[]): Rect => {
  const x = Math.min(...rs.map(r => r.x)),
    y = Math.min(...rs.map(r => r.y))
  return { x, y, w: Math.max(...rs.map(right)) - x, h: Math.max(...rs.map(bottom)) - y }
}
export const intersects = (a: Rect, b: Rect) =>
  a.x <= right(b) && right(a) >= b.x && a.y <= bottom(b) && bottom(a) >= b.y
export const inside = (r: Rect, x: number, y: number, pad = 0) =>
  x >= r.x - pad && x <= right(r) + pad && y >= r.y - pad && y <= bottom(r) + pad
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
export const round = (v: number) => Math.round(v * 100) / 100

/** 한 줄 글자의 x는 정렬 기준점이다. 글자 왼쪽 끝에서 기준점까지의 거리 */
export const anchor = (align: Align, width: number) => (align === 'center' ? width / 2 : align === 'right' ? width : 0)

/** 화면에 보이는 크기 그대로의 영역. 글자는 칸이 아니라 글자 크기다 */
export function bounds(el: El, m: Measure): Rect {
  if (el.type === 'line')
    return { x: Math.min(el.x, el.x + el.w), y: Math.min(el.y, el.y + el.h), w: Math.abs(el.w), h: Math.abs(el.h) }
  if (el.type === 'text') {
    const r = m(el.id)
    if (r) return { x: el.x + r.x, y: el.y + r.y, w: r.w, h: r.h }
    return { x: el.x, y: el.y, w: el.w, h: el.fs * el.lh }
  }
  return { x: el.x, y: el.y, w: el.w, h: el.h }
}

const segDist = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
  const dx = x2 - x1,
    dy = y2 - y1,
    len = dx * dx + dy * dy
  const t = len ? clamp(((px - x1) * dx + (py - y1) * dy) / len, 0, 1) : 0
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy)
}

/** tol: 얇은 선처럼 누르기 어려운 요소에 주는 여유 */
export function hit(el: El, x: number, y: number, m: Measure, tol: number): boolean {
  if (el.type === 'line') return segDist(x, y, el.x, el.y, el.x + el.w, el.y + el.h) <= el.sw / 2 + tol
  const b = bounds(el, m)
  if (el.type === 'text') return inside(b, x, y, tol / 2)
  // 아주 작은 도형도 누를 수 있게
  const pad = Math.min(b.w, b.h) < tol * 2 ? tol : 0
  if (!inside(b, x, y, el.type === 'shape' && !el.fill ? tol : pad)) return false
  if (el.type !== 'shape') return true
  if (el.kind === 'ellipse') {
    const rx = b.w / 2,
      ry = b.h / 2,
      cx = b.x + rx,
      cy = b.y + ry
    const at = (g: number) =>
      rx + g > 0 && ry + g > 0 ? ((x - cx) / (rx + g)) ** 2 + ((y - cy) / (ry + g)) ** 2 <= 1 : false
    return el.fill ? at(pad) : at(tol) && !at(-el.sw - tol)
  }
  // 채우지 않은 도형은 테두리만 눌린다. 안쪽은 뒤에 있는 요소가 선택된다
  return !!el.fill || !inside(b, x, y, -(el.sw + tol))
}

export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

/** 손잡이를 끈 만큼 바뀐 영역. keep: 비율 유지 */
export function resizeRect(r: Rect, h: Handle, dx: number, dy: number, keep: boolean, slide: Size, min: number): Rect {
  let l = r.x,
    t = r.y,
    rr = right(r),
    b = bottom(r)
  if (h.includes('w')) l = clamp(l + dx, Math.min(0, r.x), rr - min)
  if (h.includes('e')) rr = clamp(rr + dx, l + min, Math.max(slide.w, right(r)))
  if (h.includes('n')) t = clamp(t + dy, Math.min(0, r.y), b - min)
  if (h.includes('s')) b = clamp(b + dy, t + min, Math.max(slide.h, bottom(r)))
  if (!keep || h.length === 1 || !r.w || !r.h) return { x: l, y: t, w: rr - l, h: b - t }
  const k0 = (rr - l) / r.w,
    k1 = (b - t) / r.h
  let k = Math.abs(k0 - 1) > Math.abs(k1 - 1) ? k0 : k1
  // 비율을 지키면서도 슬라이드를 넘지 않게
  const maxW = h.includes('w') ? right(r) - Math.min(0, r.x) : Math.max(slide.w, right(r)) - r.x
  const maxH = h.includes('n') ? bottom(r) - Math.min(0, r.y) : Math.max(slide.h, bottom(r)) - r.y
  k = clamp(k, Math.max(min / r.w, min / r.h, 0.02), Math.min(maxW / r.w, maxH / r.h))
  const w = r.w * k,
    hh = r.h * k
  return { x: h.includes('w') ? right(r) - w : r.x, y: h.includes('n') ? bottom(r) - hh : r.y, w, h: hh }
}

/** 칸 가운데를 중심으로 하는 원 위의 점. 0도는 오른쪽이고 시계 방향으로 돈다 */
export const onCircle = (area: Rect, r: number, degree: number) => {
  const turn = (degree * Math.PI) / 180
  return [area.x + area.w / 2 + r * Math.cos(turn), area.y + area.h / 2 + r * Math.sin(turn)] as const
}
export const inset = (r: Rect, x: number, y = x): Rect => ({ x: r.x + x, y: r.y + y, w: r.w - x * 2, h: r.h - y * 2 })
