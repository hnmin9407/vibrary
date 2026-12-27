/** 옮기기, 크기, 순서, 묶기, 속성 바꾸기 */
import type { El, Rect, Slide } from '../model/types'
import { bottom, right, union } from '../model/geometry'
import { elOf, groupOf, keepsRatio, normalize, unitBounds, type Unit } from '../model/groups'
import { photoEdges, resizePhoto } from '../model/layout'
import * as ops from '../model/ops'
import { commit, endMerge, envOf, get, finishEdit, measure, select, size, slide, toast } from '../store'
import { movable, withSelection } from './target'

export function nudge(dx: number, dy: number, repeat: boolean) {
  if (!repeat) endMerge()
  withSelection((s, us) => commit(ops.moveUnits(s, us, dx, dy, measure, size()), { key: 'nudge' }))
}
export const order = (to: ops.OrderTo) => withSelection((s, us) => commit(ops.reorder(s, us, to)))
export const placeBeside = (us: Unit[], target: Unit, side: 'front' | 'back') => {
  finishEdit()
  commit(ops.placeBeside(slide(), us, target, side))
}
export const align = (to: ops.AlignTo) => withSelection((s, us) => commit(ops.alignUnits(s, us, to, measure, size())))
export const distribute = (axis: 'x' | 'y') => withSelection((s, us) => commit(ops.distribute(s, us, axis, measure)), 3)

/** box: 지금 위치와 크기 */
export function moveTo(us: Unit[], box: Rect, to: { x: number; y: number }) {
  finishEdit()
  commit(ops.moveUnits(slide(), movable(slide(), us), to.x - box.x, to.y - box.y, measure, size()))
}
/** 글 영역과 맞닿은 사진이면 글 영역이 남은 곳을 채운다 */
export function resizeUnits(s: Slide, us: Unit[], from: Rect, to: Rect): Slide {
  const env = envOf(get().doc, s)
  const edges = photoEdges(s, us, env.mood)
  return edges ? resizePhoto(s, us[0], edges, from, to, env) : ops.scaleUnits(s, us, from, to, size())
}
export function resizeTo(us: Unit[], box: Rect, to: { w?: number; h?: number }) {
  const page = size()
  // 맞닿은 가장자리가 왼쪽이나 위쪽인 사진은 그 반대쪽을 붙들고 바꾼다
  const edges = photoEdges(slide(), us, envOf(get().doc, slide()).mood) ?? []
  const [fromRight, fromBottom] = [edges.includes('w'), edges.includes('n')]
  const max = {
    w: fromRight ? right(box) : page.w - Math.max(0, box.x),
    h: fromBottom ? bottom(box) : page.h - Math.max(0, box.y)
  }
  const next = { ...box, w: Math.min(to.w ?? box.w, max.w), h: Math.min(to.h ?? box.h, max.h) }
  if (fromRight) next.x = right(box) - next.w
  if (fromBottom) next.y = bottom(box) - next.h
  if (keepsRatio(slide(), us)) {
    const wanted = to.w !== undefined ? to.w / box.w : (to.h ?? box.h) / box.h
    const k = Math.min(wanted, max.w / box.w, max.h / box.h)
    next.w = box.w * k
    next.h = box.h * k
  }
  commit(resizeUnits(slide(), us, box, next))
}
/** 처음 자리와 크기로 되돌린다 */
export function sendHome(us: Unit[], home: Rect, sized: boolean) {
  const now = () => union(us.map(u => unitBounds(slide(), u, measure)))
  const resize = () => {
    const box = now()
    const same = Math.round(box.w) === Math.round(home.w) && Math.round(box.h) === Math.round(home.h)
    if (sized && !same) resizeTo(us, box, { w: home.w, h: home.h })
  }
  resize()
  moveTo(us, now(), home)
  // 옮기기 전에는 슬라이드 끝에 막혀 처음 크기가 되지 못했을 수 있다
  resize()
}

export function bundle() {
  withSelection((s, us) => {
    const made = ops.bundle(s, us)
    if (made) commit(made.slide, { sel: [made.id] })
    else toast('묶을 수 없음')
  }, 2)
}
export function unbundle() {
  withSelection((s, us) => {
    let next = s
    const units: Unit[] = []
    for (const u of us) {
      const group = groupOf(next, u)
      // 카드를 골랐으면 그 목록을 푼다
      const id = group?.kind === 'item' ? group.gid! : u
      // 레이아웃의 목록은 레이아웃이 간격을 맞추므로 풀지 않는다
      if (groupOf(next, id)?.slot) units.push(u)
      else if (groupOf(next, id)) {
        const result = ops.unbundle(next, id)
        next = result.slide
        units.push(...result.units)
      } else if (elOf(next, id)) units.push(id)
    }
    if (next !== s) commit(next, { sel: normalize(next, units) })
  })
}
export function unbundleList(id: Unit) {
  select([id], true)
  unbundle()
}

type Flags = Parameters<typeof ops.setFlag>[2]
export function flag(us: Unit[], flags: Flags, key?: string) {
  finishEdit()
  commit(ops.setFlag(slide(), us, flags), { key })
}
/** 같은 종류의 요소들에 같은 값을 준다. key가 있으면 이어진 조절을 한 단계로 묶는다 */
export function update<T extends El>(els: T[], patch: Partial<T>, key?: string) {
  const ids = new Set(els.map(e => e.id))
  commit(
    ops.mapEls(slide(), ids, e => ({ ...e, ...patch }) as El),
    { key: key && key + els[0].id }
  )
}
