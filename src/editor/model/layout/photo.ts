/** 레이아웃이 놓은 사진의 크기를 바꾸면 옆이나 위아래의 글 영역이 남은 곳을 채운다 */
import type { Mood } from '../theme/moods'
import type { Rect, Slide } from '../types'
import { bottom, right, type Size } from '../geometry'
import { elOf, type Unit } from '../groups'
import { build, contentOf } from './build'
import type { Env } from './builder'
import { arranged } from './layouts'
import { rebase } from './rebase'
import { LOGO_SLOT } from './slots'
import type { PhotoEdges } from './types'

/** 글이 들어갈 수 있는 가장 큰 크기를 찾을 때 반으로 좁히는 횟수 */
const SEARCH_STEPS = 6

/** 고른 것이 글 영역과 맞닿은 사진이면 맞닿은 가장자리 */
export function photoEdges(s: Slide, us: Unit[], mood: Mood): PhotoEdges | undefined {
  const el = us.length === 1 ? elOf(s, us[0]) : undefined
  return el?.type === 'image' && el.slot && el.slot !== LOGO_SLOT ? arranged(s.layout.id, mood).photoEdges : undefined
}

/** from에서 to로 바꿀 때 각 가장자리가 바깥으로 나간 거리 */
const spread = (from: Rect, to: Rect) => ({
  n: from.y - to.y,
  e: right(to) - right(from),
  s: bottom(to) - bottom(from),
  w: from.x - to.x
})

/** 사진이 커질 크기. 글이 들어가지 않으면 들어가는 데까지만 커진다 */
function growth(s: Slide, by: Size, env: Env): Size {
  const content = contentOf(s)
  const at = (photo?: Size) => build({ ...s.layout, photo }, content, env)
  const now = at(s.layout.photo)
  const wanted = (k: number) => at({ w: now.photo.w + by.w * k, h: now.photo.h + by.h * k })
  const full = wanted(1)
  if (now.tight || !full.tight) return full.photo
  let [fits, over] = [0, 1]
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const middle = (fits + over) / 2
    if (wanted(middle).tight) over = middle
    else fits = middle
  }
  return wanted(fits).photo
}

/** 글과 맞닿은 가장자리는 레이아웃이 다시 배치하고, 나머지 가장자리는 이 사진만 바꾼다 */
export function resizePhoto(s: Slide, id: Unit, edges: PhotoEdges, from: Rect, to: Rect, env: Env): Slide {
  const out = spread(from, to)
  const square = edges === 'square'
  const inner = (edge: keyof typeof out) => (!square && edges.includes(edge) ? out[edge] : 0)
  const outer = (edge: keyof typeof out) => (square || edges.includes(edge) ? 0 : out[edge])
  const [dw, dh] = [to.w - from.w, to.h - from.h]
  const by = square
    ? { w: Math.abs(dw) > Math.abs(dh) ? dw : dh, h: 0 }
    : { w: inner('e') + inner('w'), h: inner('n') + inner('s') }
  const photo = growth(s, by, env)
  const next = by.w || by.h ? rebase(s, { before: env, env, layout: { ...s.layout, photo } }) : s
  return {
    ...next,
    els: next.els.map(e =>
      e.id === id
        ? {
            ...e,
            x: e.x - outer('w'),
            y: e.y - outer('n'),
            w: e.w + outer('w') + outer('e'),
            h: e.h + outer('n') + outer('s')
          }
        : e
    )
  }
}
