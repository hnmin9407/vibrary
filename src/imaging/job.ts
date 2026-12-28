/** 작업마다의 이미지 만들기. 창을 닫거나 원고 탭에 다녀와도 이어지고, 만든 그림은 편집을 시작할 때 저장한다 */
import { useSyncExternalStore } from 'react'
import { replaceDoc } from '../editor/actions'
import type { Slide } from '../editor/model/types'
import { toast } from '../editor/store'
import { clientOf, editBrief, openManuscript, openWork, saveWork, workOf } from '../library/store'
import { writingOf } from '../writing/assignment'
import { draw, generate, AiProblem } from '../writing/ai'
import { AT_ONCE, LOGO_FOOT } from './config'
import { compose } from './labels'
import { shotsRequest, type ShotsAnswer } from './request'
import { askOf, changeOf, docOf, planOf, promptOf, ratioFor, withPicture } from './shots'
import { findParts } from './parts'
import { sourceOf } from './source'
import type { Drawn, ImagePlan, Shot } from './types'

interface Job {
  /** 편집하던 이미지를 두고 모두 다시 만드는 중 */
  again: boolean
  /** 구성을 받는 중 */
  planning: boolean
  /** 그리는 중이거나 차례를 기다리는 이미지의 id */
  drawing: string[]
  /** 이번에 그리기로 한 장수 */
  total: number
  /** 구성이나 그림을 부탁한 때 */
  since: number
  /** 이미지의 id마다 만든 그림 */
  pictures: Record<string, Drawn>
  control: AbortController
}
const IDLE: Job = {
  again: false,
  planning: false,
  drawing: [],
  total: 0,
  since: 0,
  pictures: {},
  control: new AbortController()
}
const jobs = new Map<string, Job>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
const jobOf = (id: string) => jobs.get(id) ?? IDLE
export const useJob = (id: string) => useSyncExternalStore(subscribe, () => jobOf(id))
function set(id: string, patch: Partial<Job>) {
  jobs.set(id, { ...jobOf(id), ...patch })
  for (const listener of listeners) listener()
}
function drop(id: string) {
  jobs.delete(id)
  for (const listener of listeners) listener()
}
// 만든 그림을 쓰기 전에 창을 닫으면 브라우저가 한 번 더 묻는다
window.addEventListener('beforeunload', e => {
  if ([...jobs.values()].some(job => job.drawing.length || Object.keys(job.pictures).length)) e.preventDefault()
})

const planIn = (id: string) => workOf(id)?.brief?.images
/** 이 작업의 디자인과 거래처의 병원 이미지, 만든 그림으로 이룬 슬라이드들 */
export const planDoc = async (id: string, plan: ImagePlan, pictures: Job['pictures']) =>
  docOf(plan, await openWork(id), { photos: clientOf(workOf(id)!.clientId)!.photos, pictures })
export const reason = (e: unknown) => (e instanceof AiProblem ? e.message : '만들지 못함')

export function stop(id: string) {
  jobOf(id).control.abort()
  set(id, { planning: false, drawing: [] })
}
/** 원고를 읽고 이미지마다의 글과 프롬프트를 정한다 */
export async function makePlan(id: string) {
  const control = new AbortController()
  set(id, { planning: true, since: Date.now(), control })
  try {
    const source = sourceOf((await openManuscript(id))!)
    const { avoid } = writingOf(clientOf(workOf(id)!.clientId)!)
    const { shots } = await generate<ShotsAnswer>(shotsRequest(source, avoid), control.signal)
    const images = planOf(source, shots)
    if (control.signal.aborted || !workOf(id)) return
    if (images.shots.length) await editBrief(id, { images })
    else toast('답이 완전하지 않음')
  } catch (e) {
    if (!control.signal.aborted) toast(reason(e))
  } finally {
    if (jobOf(id).control === control) set(id, { planning: false })
  }
}
export const editPlan = (id: string, patch: Partial<ImagePlan>) =>
  editBrief(id, { images: { ...planIn(id)!, ...patch } })
export const editShot = (id: string, shot: string, patch: Partial<Shot>) =>
  editPlan(id, { shots: planIn(id)!.shots.map(s => (s.id === shot ? { ...s, ...patch } : s)) })

/** 이미지 하나를 그린다. change를 주면 앞서 만든 그림을 그 말대로 고친다 */
async function drawOne(id: string, plan: ImagePlan, shot: Shot, slide: Slide, signal: AbortSignal, change?: string) {
  const { ratio, kind, labels = [] } = shot
  const drawing = change
    ? { input: changeOf(change), picture: jobOf(id).pictures[shot.id].src }
    : { input: promptOf(askOf(plan, shot), kind), ratio: ratio ?? ratioFor(slide) }
  const src = await draw(drawing, signal)
  if (!ratio) return { src }
  const foot = workOf(id)?.doc.theme.logo ? LOGO_FOOT : 0
  const parts = await findParts(src, labels, signal).catch(() => {
    if (!signal.aborted) toast('이름표를 달지 못함')
    return []
  })
  return compose(src, parts, foot)
}
/** 고른 이미지의 그림을 몇 장씩 나누어 그린다. 실패한 것은 비워 두고 나머지를 이어 간다 */
export async function drawShots(id: string, ids: string[], change?: string) {
  const control = new AbortController()
  const plan = planIn(id)!
  set(id, { drawing: ids, total: ids.length, since: Date.now(), control })
  const problems: unknown[] = []
  try {
    const { slides } = await planDoc(id, plan, {})
    const queue = [...ids]
    const work = async () => {
      for (let next = queue.shift(); next && !control.signal.aborted; next = queue.shift()) {
        const shot = next
        const at = plan.shots.findIndex(s => s.id === shot)
        try {
          const drawn = await drawOne(id, plan, plan.shots[at], slides[at], control.signal, change)
          if (!control.signal.aborted) set(id, { pictures: { ...jobOf(id).pictures, [shot]: drawn } })
        } catch (e) {
          problems.push(e)
        }
        if (!control.signal.aborted) set(id, { drawing: jobOf(id).drawing.filter(s => s !== shot) })
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, work))
  } catch (e) {
    problems.push(e)
  }
  if (control.signal.aborted) return
  set(id, { drawing: [] })
  if (problems.length) toast(`${problems.length}장 실패 · ${reason(problems[0])}`)
}
/** 편집하던 이미지는 새것으로 바꿀 때까지 그대로 있다 */
export const startAgain = (id: string) => set(id, { again: true })
export function leaveAgain(id: string) {
  stop(id)
  drop(id)
}
/** 만든 그림을 넣어 저장하고 편집을 시작한다. 편집하던 것이 있으면 한 번에 되돌릴 수 있게 바꾼다 */
export async function finish(id: string) {
  const plan = planIn(id)!
  try {
    const doc = await planDoc(id, plan, jobOf(id).pictures)
    const slides = doc.slides.map((s, i) => {
      const shot = plan.shots[i]
      return withPicture(s, undefined, shot.prompt ? askOf(plan, shot) : undefined)
    })
    if (jobOf(id).again) replaceDoc({ ...doc, slides })
    else await saveWork(id, 'doc', { ...doc, slides })
    drop(id)
  } catch {
    toast('저장하지 못함')
  }
}
