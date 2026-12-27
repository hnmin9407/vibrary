/** 편집 화면의 사진 칸 하나에 그림을 새로 그린다. 다른 것을 고르거나 다른 탭에 다녀와도 이어진다 */
import { useSyncExternalStore } from 'react'
import { fillImage } from '../editor/actions'
import { isPrompt } from '../editor/model/layout'
import type { ImageEl, Slide } from '../editor/model/types'
import { plain } from '../editor/richtext'
import { toast } from '../editor/store'
import { draw } from '../writing/gemini'
import { reason } from './job'
import { changeOf, promptOf, ratioOf } from './shots'

interface Redraw {
  since: number
  control: AbortController
}
let running: ReadonlyMap<string, Redraw> = new Map()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function set(id: string, redraw?: Redraw) {
  const next = new Map(running)
  if (redraw) next.set(id, redraw)
  else next.delete(id)
  running = next
  for (const listener of listeners) listener()
}
/** 그리고 있는 모든 사진 칸 */
export const useRedraws = () => useSyncExternalStore(subscribe, () => running)
export const useRedraw = (id: string) => useSyncExternalStore(subscribe, () => running.get(id))
export function stopRedraw(id: string) {
  running.get(id)?.control.abort()
  set(id)
}
/** 원고로 만든 말이 없는 칸은 글의 제목과 슬라이드에 쓴 글을 바탕으로 한다 */
function promptFrom(title: string, { els }: Slide) {
  const texts = els.flatMap(e => (e.type === 'text' && !isPrompt(e.html) ? [plain(e.html).trim()] : []))
  return `다음 내용을 설명하는 블로그 이미지에 어울리는 사진.\n글의 제목: ${title}\n${texts.filter(Boolean).join('\n')}`.trim()
}
/** change를 주면 지금 사진을 그 말대로 고친다. 다 되면 true */
export async function redraw({ id, w, h, ask, src: now }: ImageEl, slide: Slide, title: string, change?: string) {
  const mine = { since: Date.now(), control: new AbortController() }
  const { signal } = mine.control
  set(id, mine)
  try {
    const prompt = ask?.prompt || promptFrom(title, slide)
    const drawing =
      change && now
        ? { input: changeOf(change), picture: now }
        : { input: promptOf({ prompt, note: ask?.note ?? '' }, slide.kind), ratio: ratioOf({ w, h }) }
    const src = await draw(drawing, signal)
    if (signal.aborted) return false
    const filled = fillImage(id, src, { keep: !!change })
    if (!filled) toast('그림을 넣을 사진 칸이 없음')
    return filled
  } catch (e) {
    if (!signal.aborted) toast(reason(e))
    return false
  } finally {
    if (running.get(id) === mine) set(id)
  }
}
