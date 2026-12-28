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
import {
  COVER_LAYOUT,
  ILLUSTRATION_LAYOUTS,
  ILLUSTRATION_RATIOS,
  LABELS_MAX,
  LAYOUT_USES,
  RATIOS,
  STYLES,
  WHOLE_LAYOUT
} from './config'
import { ITEM_FIELDS, TEXT_FIELDS, type ShotAnswer } from './request'
import type { Source, Spot } from './source'
import { labelEls } from './labels'
import type { Drawn, ImagePlan, Shot, ShotKind } from './types'

const html = (text = '') => escape(text.replaceAll('**', '').trim()).replaceAll('\n', '<br>')

/** 레이아웃에 있는 칸만 남긴다. 받지 못한 칸은 비워 안내 글이 보이지 않게 한다 */
export function contentFrom(layout: string, answer: ShotAnswer): Content {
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
const illustrated = ({ ratio = '', labels = [] }: ShotAnswer) => ({
  ratio: ILLUSTRATION_RATIOS.includes(ratio) ? ratio : ILLUSTRATION_RATIOS[0],
  labels: [...new Set(labels.map(name => name.trim()).filter(Boolean))].slice(0, LABELS_MAX)
})
/** AI가 프롬프트를 비워 보냈으면 원고의 자리에 적힌 내용으로 그린다 */
function toShot({ kind, note }: Spot, answer: ShotAnswer): Shot {
  const layout = layoutFor(kind, answer)
  const whole = layout === WHOLE_LAYOUT
  const drawn = whole || layoutOf(layout).fields.includes('photo')
  const prompt = drawn ? answer.prompt?.trim() || note.trim() : ''
  return {
    id: uid(),
    kind,
    layout,
    content: whole ? {} : contentFrom(layout, answer),
    prompt,
    on: !!prompt,
    ...(whole && kind === 'illustration' && illustrated(answer))
  }
}
/** 첫 스튜디오 이미지는 썸네일이다 */
const toCover = (title: string, spot: Spot, answer: ShotAnswer) =>
  toShot(spot, { ...answer, layout: COVER_LAYOUT, title: answer.title?.trim() || title })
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
export function planOf({ title, spots, photos }: Source, answers: ShotAnswer[]): ImagePlan {
  const left = [...answers]
  const shots = spots.flatMap((spot, i) => {
    const at = left.findIndex(answer => answer.kind === spot.kind)
    if (at < 0) return []
    const [answer] = left.splice(at, 1)
    return [i === 0 && spot.kind === 'slide' ? toCover(title, spot, answer) : toShot(spot, answer)]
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
export function promptOf({ prompt, note }: PictureAsk, kind: ShotKind = 'slide') {
  const added = note.trim() ? [`[추가 의견] 앞의 내용과 다르면 이 의견을 따른다.\n${note.trim()}`] : []
  return [STYLES[kind], prompt, ...added].join('\n\n')
}
/** 만든 그림을 고쳐 달라는 말 */
export const changeOf = (request: string) =>
  `이 이미지에서 아래에 적은 것만 고친다. 적지 않은 부분의 내용, 구도, 색은 그대로 둔다.
글자, 로고, 워터마크를 새로 넣지 않는다.

[수정할 내용]
${request.trim()}`

const photoIn = ({ els }: Slide) => els.find((e): e is ImageEl => e.type === 'image' && !e.logo)
/** 그림이 들어갈 자리가 있는 슬라이드인지 */
export const isDrawn = (slide: Slide) => !!photoIn(slide)

interface Given {
  /** 거래처에 올려 둔 병원 이미지 */
  photos?: ClinicPhoto[]
  /** 이미지의 id마다 만든 그림 */
  pictures?: Record<string, Drawn>
}
/** 구성한 대로 만든 슬라이드들. base의 디자인과 크기를 쓰고, 메디컬 삽화의 높이는 그림에 맞춘다 */
export async function docOf({ shots }: ImagePlan, base: Doc, { photos = [], pictures = {} }: Given): Promise<Doc> {
  const { theme, w, h } = base
  const drawn = shots.map(({ id }): Drawn | undefined => pictures[id])
  const heights = shots.map(({ ratio }, i) => (ratio ? heightFor(w, drawn[i]?.size ?? sizeOf(ratio)) : undefined))
  const doc = await draftDoc(
    theme,
    base,
    shots.map((shot, i) => ({ ...shot, h: heights[i] }))
  )
  const slides = doc.slides.map((slide, i) => {
    const { kind, layout, photo } = shots[i]
    const src = drawn[i]?.src ?? photos.find(p => p.id === photo)?.src ?? null
    const s = kind === 'slide' ? slide : { ...slide, kind, clinicPhoto: photo }
    if (layout !== WHOLE_LAYOUT) return src ? withPicture(s, src) : s
    const page = { w, h: heights[i] ?? h }
    return { ...s, els: [image(0, 0, page.w, page.h, { src }), ...labelEls(drawn[i]?.labels ?? []), ...s.els] }
  })
  return { ...doc, slides }
}
const heightFor = (w: number, size: Size) => Math.round((w * size.h) / size.w)
function sizeOf(ratio: string): Size {
  const [w, h] = ratio.split(':').map(Number)
  return { w, h }
}
/** 그림과 부탁한 말을 넣는다. 부탁한 말은 편집 화면에서 이어 쓴다 */
export function withPicture(slide: Slide, src?: string, ask?: PictureAsk): Slide {
  const photo = photoIn(slide)
  if (!photo) return slide
  return { ...slide, els: slide.els.map(e => (e === photo ? { ...photo, src: src ?? photo.src, ask } : e)) }
}
export const ratioFor = (slide: Slide) => ratioOf(photoIn(slide)!)
/** 자리와 가장 가까운 비율 */
export function ratioOf({ w, h }: Size) {
  const far = (ratio: string) => {
    const size = sizeOf(ratio)
    return Math.abs(Math.log((w * size.h) / (h * size.w)))
  }
  return RATIOS.reduce((best, ratio) => (far(ratio) < far(best) ? ratio : best))
}
