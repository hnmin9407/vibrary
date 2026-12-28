/** 편집 화면의 사진 칸 하나에 그림을 새로 그린다 */
import { fillImage } from '../editor/actions'
import { isPrompt } from '../editor/model/layout'
import type { ImageEl, Slide } from '../editor/model/types'
import { plain } from '../editor/richtext'
import { toast } from '../editor/store'
import { draw } from '../writing/ai'
import { run } from './running'
import { changeOf, promptOf, ratioOf } from './shots'

/** 원고로 만든 말이 없는 칸은 글의 제목과 슬라이드에 쓴 글을 바탕으로 한다 */
function promptFrom(title: string, { els }: Slide) {
  const texts = els.flatMap(e => (e.type === 'text' && !isPrompt(e.html) ? [plain(e.html).trim()] : []))
  return `다음 내용을 설명하는 블로그 이미지에 어울리는 사진.\n글의 제목: ${title}\n${texts.filter(Boolean).join('\n')}`.trim()
}
/** change를 주면 지금 사진을 그 말대로 고친다. 다 되면 true */
export const redraw = ({ id, w, h, ask, src: now }: ImageEl, slide: Slide, title: string, change?: string) =>
  run(id, async signal => {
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
  })
