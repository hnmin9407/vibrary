/** AI가 정한 구성을 슬라이드로 바꾸고, 만든 그림을 넣는다 */
import { draftDoc } from '../editor/actions'
import type { Content, PictureAsk } from '../editor/model/content'
import { image } from '../editor/model/create'
import type { Size } from '../editor/model/geometry'
import { layoutOf } from '../editor/model/layout'
import type { Doc, ImageEl, Slide } from '../editor/model/types'
import { uid } from '../editor/model/uid'
import { ICONS } from '../editor/view/icons'
import type { ClinicPhoto } from '../library/store'
import { escape } from '../editor/richtext'
import { COVER_LAYOUT, ILLUSTRATION_LAYOUTS, LAYOUT_USES, RATIOS, STYLE, WHOLE_LAYOUT } from './config'
import { isLongTitle, ITEM_FIELDS, TEXT_FIELDS, type ShotAnswer } from './request'
import type { Source } from './source'
import type { ImagePlan, Shot, ShotKind } from './types'

const html = (text = '') => escape(text.replaceAll('**', '').trim()).replaceAll('\n', '<br>')

/** 레이아웃에 있는 칸만 남긴다. 받지 못한 칸은 비워 안내 글이 보이지 않게 한다 */
function contentOf(layout: string, answer: ShotAnswer): Content {
  const { fields, items, sample } = layoutOf(layout)
  const texts = TEXT_FIELDS.filter(f => fields.includes(f)).map(f => [f, html(answer[f])])
  if (!items) return Object.fromEntries(texts)
  return {
    ...Object.fromEntries(texts),
    items: (answer.items ?? []).slice(0, sample.items!.length).map(item => ({
      ...Object.fromEntries(ITEM_FIELDS.filter(f => items.fields.includes(f)).map(f => [f, html(item[f])])),
      ...(item.icon && item.icon in ICONS && { icon: item.icon })
    }))
  }
}
const FALLBACK = 'definition'
function layoutFor(kind: ShotKind, { layout }: ShotAnswer) {
  if (kind === 'slide') return layout in LAYOUT_USES ? layout : FALLBACK
  return kind === 'illustration' && ILLUSTRATION_LAYOUTS.includes(layout) ? layout : WHOLE_LAYOUT
}
function toShot(kind: ShotKind, answer: ShotAnswer): Shot {
  const layout = layoutFor(kind, answer)
  const whole = layout === WHOLE_LAYOUT
  const drawn = whole || layoutOf(layout).fields.includes('photo')
  const prompt = drawn ? (answer.prompt ?? '').trim() : ''
  return { id: uid(), kind, layout, content: whole ? {} : contentOf(layout, answer), prompt, on: !!prompt }
}
/** 첫 스튜디오 이미지는 썸네일이다 */
const toCover = (title: string, answer: ShotAnswer) =>
  toShot('slide', { ...answer, layout: COVER_LAYOUT, title: !title || isLongTitle(title) ? answer.title : title })
const photoShot = (photo: string): Shot => ({
  id: uid(),
  kind: 'doctor',
  layout: WHOLE_LAYOUT,
  photo,
  content: {},
  prompt: '',
  on: false
})
/** 부탁한 종류와 차례를 지키고, 올려 둔 병원 이미지는 뒤에 붙인다 */
export function planOf({ title, kinds, photos }: Source, answers: ShotAnswer[]): ImagePlan {
  const left = [...answers]
  const shots = kinds.flatMap((kind, i) => {
    const at = left.findIndex(answer => answer.kind === kind)
    if (at < 0) return []
    const [answer] = left.splice(at, 1)
    return [i === 0 && kind === 'slide' ? toCover(title, answer) : toShot(kind, answer)]
  })
  return { id: uid(), shots: shots.length ? [...shots, ...photos.map(photoShot)] : [] }
}

/** 이 이미지의 그림을 부탁하는 말과, 모든 이미지와 이 이미지에 덧붙인 의견 */
export const askOf = (plan: ImagePlan, { prompt, note }: Shot): PictureAsk => ({
  prompt,
  note: [plan.note, note]
    .map(text => text?.trim())
    .filter(Boolean)
    .join('\n')
})
/** 덧붙인 의견이 있을 때만 함께 보낸다 */
export function promptOf({ prompt, note }: PictureAsk) {
  const added = note.trim() ? [`[추가 의견] 앞의 내용과 다르면 이 의견을 따른다.\n${note.trim()}`] : []
  return [STYLE, prompt, ...added].join('\n\n')
}

const photoIn = ({ els }: Slide) => els.find((e): e is ImageEl => e.type === 'image' && !e.logo)
/** 그림이 들어갈 자리가 있는 슬라이드인지 */
export const isDrawn = (slide: Slide) => !!photoIn(slide)

/** 그림을 만들기 전의 슬라이드들. 올려 둔 병원 이미지는 들어 있다. base의 디자인과 크기를 쓴다 */
export async function docOf({ shots }: ImagePlan, { theme, w, h }: Doc, photos: ClinicPhoto[] = []): Promise<Doc> {
  const srcOf = (id?: string) => photos.find(p => p.id === id)?.src ?? null
  const doc = await draftDoc(theme, { w, h }, shots)
  const slides = doc.slides.map((s, i) =>
    shots[i].layout === WHOLE_LAYOUT ? { ...s, els: [image(0, 0, w, h, { src: srcOf(shots[i].photo) }), ...s.els] } : s
  )
  return { ...doc, slides }
}
/** 그림과 부탁한 말을 넣는다. 부탁한 말은 편집 화면에서 이어 쓴다 */
export function withPicture(slide: Slide, src?: string, ask?: PictureAsk): Slide {
  const photo = photoIn(slide)
  if (!photo || !(src || ask)) return slide
  return { ...slide, els: slide.els.map(e => (e === photo ? { ...photo, src: src ?? photo.src, ask } : e)) }
}
export const ratioFor = (slide: Slide) => ratioOf(photoIn(slide)!)
/** 자리와 가장 가까운 비율 */
export function ratioOf({ w, h }: Size) {
  const far = (ratio: string) => {
    const [a, b] = ratio.split(':').map(Number)
    return Math.abs(Math.log((w * b) / (h * a)))
  }
  return RATIOS.reduce((best, ratio) => (far(ratio) < far(best) ? ratio : best))
}
