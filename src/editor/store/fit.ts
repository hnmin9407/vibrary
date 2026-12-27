/** 글이 길어지거나 커져서 슬라이드나 카드를 벗어나면 줄을 바꾸거나 안으로 옮긴다 */
import { CARD_PADDING, FIT_TEXT, MARGIN } from '../config'
import type { Rect, TextEl } from '../model/types'
import { bounds, right, type Size } from '../model/geometry'
import { ancestors, elOf } from '../model/groups'
import { patchEl } from '../model/ops'
import { measure } from './measure'
import { get, previewing, set, size, slide, withSlide } from './state'

/** 줄을 바꾼 폭이 슬라이드의 이 비율보다 좁으면 왼쪽 여백부터 다시 놓는다 */
const NARROW = 0.4

function wrapText(el: TextEl, box: Rect, page: Size, cell?: Rect): Partial<TextEl> | null {
  if (!el.hug) return null
  if (cell) {
    const edge = right(cell) - CARD_PADDING
    if (box.x >= edge || right(box) <= edge + 0.5) return null
    const x = Math.max(0, box.x)
    return { hug: false, x, w: Math.max(edge - x, el.fs * 2) }
  }
  if (box.x >= page.w || box.w <= page.w - MARGIN || right(box) <= page.w) return null
  const x = Math.max(MARGIN, box.x)
  const w = page.w - MARGIN - x
  return w < page.w * NARROW
    ? { hug: false, x: MARGIN, w: page.w - MARGIN * 2 }
    : { hug: false, x, w: Math.max(w, el.fs * 2) }
}
/** 벗어난 만큼 되돌아올 거리. 칸보다 길면 시작 쪽을 맞춘다 */
function overflow(at: number, length: number, max: number) {
  const room = max - at - length
  if (room < 0) return Math.max(room, -at)
  return at < 0 ? Math.min(-at, room) : 0
}
function pullInside(el: TextEl, box: Rect, page: Size): Partial<TextEl> | null {
  const dx = overflow(box.x, box.w, page.w)
  const dy = overflow(box.y, box.h, page.h)
  return Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 ? { x: el.x + dx, y: el.y + dy } : null
}

/** 직전 동작에 합쳐져 되돌리기는 한 단계다 */
export function requestFit(id: string, tries = FIT_TEXT.tries) {
  const { doc } = get()
  setTimeout(() => {
    if (get().doc !== doc || previewing()) return
    const s = slide()
    const el = elOf(s, id)
    if (el?.type !== 'text' || !measure(id)) return
    const box = bounds(el, measure)
    const cell = ancestors(s, id).find(g => g.kind === 'item')?.cell
    const patch = wrapText(el, box, size(), cell) ?? pullInside(el, box, size())
    if (!patch) return
    // 넣자마자 자리를 맞춘 것이면 맞춘 자리가 처음 자리다
    const { made } = el
    const home = made?.x === el.x && made.y === el.y ? { made: { ...made, ...patch } } : {}
    set({ doc: withSlide(patchEl(s, id, { ...patch, ...home })) })
    if (tries > 1) requestFit(id, tries - 1)
  }, FIT_TEXT.settleMs)
}
