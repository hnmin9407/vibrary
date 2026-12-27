/** 저장한 원고를 AI에 보낼 글로 바꾼다 */
import type { JSONContent } from '@tiptap/core'
import { SLIDE_COUNT } from './config'
import { CLINIC_PLACE } from '../manuscript/places'
import { titleIn } from '../manuscript/title'
import type { ShotKind } from './types'

export interface Source {
  title: string
  text: string
  /** 만들 이미지의 종류. 원고의 이미지 번호와 맞게 스튜디오 이미지가 먼저 온다 */
  kinds: ShotKind[]
  /** 원고에 넣은 병원 이미지의 id. 그리지 않고 그대로 쓴다 */
  photos: string[]
}
const KIND_OF: Record<string, ShotKind> = { '메디컬 삽화': 'illustration', [CLINIC_PLACE]: 'doctor' }
const kindOf = (name: string | null) => (name ? KIND_OF[name] : 'slide')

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
  const places = all.filter(({ attrs }) => !attrs?.photo).map(({ attrs }) => kindOf(attrs?.name))
  const count = (kind: ShotKind) => places.filter(place => place === kind).length
  const repeat = (kind: ShotKind, times: number) => Array.from({ length: times }, () => kind)
  return {
    title: titleIn({ content }),
    text: content.map(lineOf).filter(Boolean).join('\n\n'),
    kinds: [
      ...repeat('slide', count('slide') || SLIDE_COUNT),
      ...repeat('illustration', count('illustration')),
      ...repeat('doctor', count('doctor'))
    ],
    photos: all.flatMap(({ attrs }) => (attrs?.photo ? [attrs.photo as string] : []))
  }
}
