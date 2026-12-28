/** 이미지나 지도가 들어갈 자리의 이름과 차례 */
import type { Node } from '@tiptap/pm/model'
import { mainsOf, type Picture, type Theme } from '../editor/model/theme'
import type { Doc, SlideKind } from '../editor/model/types'
import type { ImagePlan } from '../imaging/types'
import type { Client, ClinicPhoto, Work } from '../library/store'
import { PLACES } from './config'
import { ENDING_LIST } from './endings'

/** number: 이미지 가운데 몇 번째인지 */
export const placeName = (place: Node, number: number): string => place.attrs.name ?? `이미지${number}`
export const isImage = (node: Node) => node.type.name === 'place' && !node.attrs.name

export const ILLUSTRATION_PLACE = '메디컬 삽화'
export const VIDEO_PLACE = '유튜브 영상'
/** 거래처에 올려 둔 병원 이미지가 들어가는 자리 */
export const CLINIC_PLACE = '병원 이미지'
/** 거래처에 올려 둔 것 가운데 이 자리에 넣을 수 있는 이미지 */
export function photosFor(name: string | null, { photos = [], banners = {} }: Pick<Client, 'photos' | 'banners'>) {
  if (name === CLINIC_PLACE) return photos
  const ending = ENDING_LIST.find(e => e.name === name)
  return (ending && banners[ending.id]) ?? []
}

/** 메인색에 맞춰 올려 둔 것이 있으면 그것을, 없으면 원래 이미지를 쓴다 */
export const wornBy = (photo: ClinicPhoto, theme: Theme): Picture =>
  photo.colors?.[mainsOf(theme).indexOf(theme.main)] ?? photo

/** 이 자리에 넣은 이미지 */
export function photoFor({ attrs }: Node, client: Client, theme: Theme): Picture | undefined {
  const photo = photosFor(attrs.name, client).find(p => p.id === attrs.photo)
  return photo && wornBy(photo, theme)
}

/** 슬라이드가 들어가는 자리의 종류 */
const KIND_OF: Record<string, SlideKind> = { [ILLUSTRATION_PLACE]: 'illustration', [CLINIC_PLACE]: 'doctor' }
/** 슬라이드가 들어가지 않는 자리면 undefined */
export const kindOf = (name: string | null) => (name ? KIND_OF[name] : 'slide')

/** pos에 있는 자리가 같은 이름의 자리 가운데 몇 번째인지. 올려 둔 이미지를 넣은 자리는 세지 않는다 */
export function placeNumber(doc: Node, pos: number) {
  const name = doc.nodeAt(pos)?.attrs.name
  let number = 1
  doc.forEach((node, at) => {
    if (at < pos && node.type.name === 'place' && node.attrs.name === name && !node.attrs.photo) number++
  })
  return number
}
/** 그려서 만든 이미지가 들어가는 자리에 보일 슬라이드 */
export function slideFor({ slides }: Doc, name: string | null, number: number) {
  const kind = kindOf(name)
  return kind && slides.filter(s => (s.kind ?? 'slide') === kind && !s.clinicPhoto)[number - 1]
}
/** 올려 둔 병원 이미지로 만든 슬라이드. 슬라이드에 id를 적기 전의 작업은 구성한 차례로 찾는다 */
export function photoSlide({ slides }: Doc, photo: string, plan?: ImagePlan) {
  const found = slides.find(s => s.clinicPhoto === photo)
  if (found) return found
  const made = slides.filter(s => s.kind === 'doctor')
  const shots = plan?.shots.filter(s => s.kind === 'doctor') ?? []
  if (made.length !== shots.length || made.some(s => s.clinicPhoto)) return
  return made[shots.findIndex(s => s.photo === photo)]
}
/** 이 자리에 넣은 병원 이미지로 만든 슬라이드 */
export function editedPhoto({ attrs }: Node, { doc, brief, unstarted }: Pick<Work, 'doc' | 'brief' | 'unstarted'>) {
  return attrs.name === CLINIC_PLACE && attrs.photo && !unstarted
    ? photoSlide(doc, attrs.photo, brief?.images)
    : undefined
}

const IMAGE = /^\[\s*이미지\s*\d*\s*\]$/
/** '[이미지1]'처럼 글로 적은 자리. 자리가 아니면 undefined, 이미지면 빈 이름 */
export function placeIn(text: string): string | undefined {
  const line = text.trim()
  if (IMAGE.test(line)) return ''
  return PLACES.find(name => line === `[${name}]`)
}
