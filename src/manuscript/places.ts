/** 이미지나 지도가 들어갈 자리의 이름과 차례 */
import type { Node } from '@tiptap/pm/model'
import type { Client } from '../library/store'
import { PLACES } from './config'
import { ENDING_LIST } from './endings'

/** number: 이미지 가운데 몇 번째인지 */
export const placeName = (place: Node, number: number): string => place.attrs.name ?? `이미지${number}`
export const isImage = (node: Node) => node.type.name === 'place' && !node.attrs.name

/** 거래처에 올려 둔 병원 이미지가 들어가는 자리 */
export const CLINIC_PLACE = '병원 이미지'
/** 거래처에 올려 둔 것 가운데 이 자리에 넣을 수 있는 이미지 */
export function photosFor(name: string | null, { photos = [], banners = {} }: Pick<Client, 'photos' | 'banners'>) {
  if (name === CLINIC_PLACE) return photos
  const ending = ENDING_LIST.find(e => e.name === name)
  return (ending && banners[ending.id]) ?? []
}

/** pos에 있는 이미지 자리가 몇 번째인지 */
export function imageNumber(doc: Node, pos: number) {
  let number = 1
  doc.forEach((node, at) => {
    if (at < pos && isImage(node)) number++
  })
  return number
}

const IMAGE = /^\[\s*이미지\s*\d*\s*\]$/
/** '[이미지1]'처럼 글로 적은 자리. 자리가 아니면 undefined, 이미지면 빈 이름 */
export function placeIn(text: string): string | undefined {
  const line = text.trim()
  if (IMAGE.test(line)) return ''
  return PLACES.find(name => line === `[${name}]`)
}
