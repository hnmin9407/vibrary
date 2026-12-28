/** 편집 화면의 슬라이드 한 장을 AI로 다시 만든다 */
import { recompose } from '../editor/actions'
import { PHOTO_CENTER } from '../editor/config'
import type { Content, Photo } from '../editor/model/content'
import { contentOf, defaultRef, isPrompt, layoutOf, layoutSlide } from '../editor/model/layout'
import type { Slide } from '../editor/model/types'
import { plain } from '../editor/richtext'
import { envOf, get, toast } from '../editor/store'
import { clientOf, openManuscript, workOf } from '../library/store'
import { draw, generate } from '../writing/ai'
import { writingOf } from '../writing/assignment'
import { ITEM_FIELDS, remakeRequest, TEXT_FIELDS, type ShotAnswer, type ShotsAnswer } from './request'
import { run } from './running'
import { contentFrom, promptOf, ratioFor } from './shots'
import { sourceOf } from './source'
import { LAYOUT_USES } from './config'

const words = (html = '') => (isPrompt(html) ? '' : plain(html).trim())
/** 지금 슬라이드를 AI가 답하는 모양으로 적은 것 */
function answerOf({ layout }: Slide, content: Content): ShotAnswer {
  const texts = TEXT_FIELDS.map(f => [f, words(content[f])]).filter(([, text]) => text)
  const items = content.items?.map(item => ({
    ...(item.icon && { icon: item.icon }),
    ...Object.fromEntries(ITEM_FIELDS.map(f => [f, words(item[f])]).filter(([, text]) => text))
  }))
  return { kind: 'slide', layout: layout.id, ...Object.fromEntries(texts), items, prompt: content.photo?.ask?.prompt }
}
/** 같은 레이아웃이면 AI가 다루지 않는 칸과 사진은 지금 것을 이어 쓴다 */
function merged(now: Content, next: Content): Content {
  const items = next.items?.map((item, i) => ({ ...now.items?.[i], ...item }))
  return { ...now, ...next, ...(items && { items }) }
}
/** 새 그림이 필요할 때만 그린다. slide: 그림이 놓일 모습 */
async function photoOf(slide: Slide, now: Photo | undefined, prompt: string, fresh: boolean, signal: AbortSignal) {
  const asked = now?.ask?.prompt ?? ''
  if (now?.src && !fresh && (!prompt || prompt === asked)) return now
  if (!prompt) return now
  const ask = { prompt, note: now?.ask?.note ?? '' }
  const src = await draw({ input: promptOf(ask), ratio: ratioFor(slide) }, signal)
  return { src, px: PHOTO_CENTER, py: PHOTO_CENTER, ask }
}
/** change가 비면 새로 구성하고, 있으면 적은 것만 고친다. 다 되면 true */
export const remake = (workId: string, slide: Slide, change = '') =>
  run(slide.id, async signal => {
    const source = sourceOf((await openManuscript(workId))!)
    const { avoid } = writingOf(clientOf(workOf(workId)!.clientId)!)
    const now = contentOf(slide)
    const others = get().doc.slides.flatMap(s => (s.id === slide.id || s.kind ? [] : [s.layout.id]))
    const request = remakeRequest(source, avoid, { now: answerOf(slide, now), others, change })
    const { shots } = await generate<ShotsAnswer>(request, signal)
    const [answer] = shots
    if (!answer) {
      toast('답이 완전하지 않음')
      return false
    }
    const current = slide.layout.id
    const layout = answer.layout in LAYOUT_USES ? answer.layout : current
    const made = contentFrom(layout, answer)
    const content = layout === current ? merged(now, made) : made
    if (layoutOf(layout).fields.includes('photo')) {
      const placed = layoutSlide(defaultRef(layout), content, envOf(get().doc, slide))
      content.photo = await photoOf(placed, now.photo, answer.prompt?.trim() ?? '', !change, signal)
    }
    if (signal.aborted) return false
    return recompose(slide.id, layout, content)
  })
