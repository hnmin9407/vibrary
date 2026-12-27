/** 편집 화면의 사진 칸 하나에 그림을 새로 그린다. 다른 것을 고르거나 다른 탭에 다녀와도 이어진다 */
import { useSyncExternalStore } from 'react'
import { fillImage } from '../editor/actions'
import { isPrompt } from '../editor/model/layout'
import type { ImageEl, Slide } from '../editor/model/types'
import { plain } from '../editor/richtext'
import { toast } from '../editor/store'
import { draw } from '../writing/gemini'
import { reason } from './job'
import { promptOf, ratioOf } from './shots'

interface Redraw {
  since: number
  control: AbortController
}
const running = new Map<string, Redraw>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function set(id: string, redraw?: Redraw) {
  if (redraw) running.set(id, redraw)
  else running.delete(id)
  for (const listener of listeners) listener()
}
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
export async function redraw({ id, w, h, ask }: ImageEl, slide: Slide, title: string) {
  const mine = { since: Date.now(), control: new AbortController() }
  const { signal } = mine.control
  set(id, mine)
  try {
    const prompt = ask?.prompt || promptFrom(title, slide)
    const src = await draw(promptOf({ prompt, note: ask?.note ?? '' }), ratioOf({ w, h }), signal)
    if (!signal.aborted && !fillImage(id, src)) toast('그림을 넣을 사진 칸이 없음')
  } catch (e) {
    if (!signal.aborted) toast(reason(e))
  } finally {
    if (running.get(id) === mine) set(id)
  }
}
