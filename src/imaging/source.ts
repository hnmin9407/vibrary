/** 저장한 원고를 AI에 보낼 글로 바꾼다 */
import type { JSONContent } from '@tiptap/core'
import { SLIDE_COUNT } from './config'
import { kindOf } from '../manuscript/places'
import { titleIn } from '../manuscript/title'
import type { ShotKind } from './types'

/** 만들 이미지 하나 */
export interface Spot {
  kind: ShotKind
  /** 원고의 자리에 적힌, 담을 내용 */
  note: string
}
export interface Source {
  title: string
  text: string
  /** 원고의 이미지 번호와 맞게 스튜디오 이미지가 먼저 온다 */
  spots: Spot[]
  /** 원고에 넣은 병원 이미지의 id. 그리지 않고 그대로 쓴다 */
  photos: string[]
}
const inline = ({ type, text, content = [] }: JSONContent): string =>
  type === 'hardBreak' ? '\n' : (text ?? content.map(inline).join(''))

function lineOf(node: JSONContent): string {
  const { type, content = [], attrs } = node
  switch (type) {
    case 'title':
      return `제목: ${inline(node)}`
    case 'heading':
      return `## ${inline(node)}`
    case 'bulletList':
    case 'orderedList':
      return content.map(item => `- ${inline(item)}`).join('\n')
    case 'table':
      return content.map(row => (row.content ?? []).map(inline).join(' | ')).join('\n')
    case 'place':
      return kindOf(attrs?.name) && !attrs?.photo ? `[${attrs?.name ?? '이미지'}: ${attrs?.note ?? ''}]` : ''
    default:
      return inline(node)
  }
}
export function sourceOf({ content = [] }: JSONContent): Source {
  const all = content.filter(({ type, attrs }) => type === 'place' && kindOf(attrs?.name))
  const places = all
    .filter(({ attrs }) => !attrs?.photo)
    .map(({ attrs }): Spot => ({ kind: kindOf(attrs?.name)!, note: attrs?.note ?? '' }))
  const spotsOf = (kind: ShotKind) => places.filter(place => place.kind === kind)
  const slides = spotsOf('slide')
  return {
    title: titleIn({ content }),
    text: content.map(lineOf).filter(Boolean).join('\n\n'),
    spots: [
      ...(slides.length ? slides : Array.from({ length: SLIDE_COUNT }, (): Spot => ({ kind: 'slide', note: '' }))),
      ...spotsOf('illustration'),
      ...spotsOf('doctor')
    ],
    photos: all.flatMap(({ attrs }) => (attrs?.photo ? [attrs.photo as string] : []))
  }
}
