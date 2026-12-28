/** AI가 쓴 초안을 원고로 바꾼다 */
import type { JSONContent } from '@tiptap/core'
import type { QuoteLook } from '../manuscript/config'
import { ENDINGS } from '../manuscript/endings'
import { CLINIC_PLACE, ILLUSTRATION_PLACE, VIDEO_PLACE } from '../manuscript/places'
import { videoLink } from '../manuscript/youtube'
import { greetingOf, type Assignment, type DraftAssignment } from './prompts'
import type { DraftAnswer, DraftBlock } from './schemas'

const MARKED = /(\*\*[^*]+\*\*)/

export function inline(line: string, accent: string): JSONContent[] {
  return line
    .split(MARKED)
    .filter(Boolean)
    .map(text => {
      if (!MARKED.test(text)) return { type: 'text', text }
      const marks = [{ type: 'bold' }, { type: 'textStyle', attrs: { color: accent } }]
      return { type: 'text', text: text.slice(2, -2), marks }
    })
}
const plain = (text: string) => text.replaceAll('**', '').trim()
const lines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

/** 줄은 화면의 폭에 맞춰 바뀌므로 문단 안에서는 나누지 않는다 */
const paragraph = (text: string, accent: string): JSONContent => ({
  type: 'paragraph',
  content: inline(lines(text).join(' '), accent)
})
const place = (name: string | null, note?: string): JSONContent => ({
  type: 'place',
  attrs: { name, note: note == null ? null : plain(note) }
})
const quote = (look: QuoteLook, body: JSONContent): JSONContent => ({
  type: 'blockquote',
  attrs: { look },
  content: [body]
})
function table(rows: string[][], accent: string): JSONContent {
  const width = Math.max(...rows.map(row => row.length))
  return {
    type: 'table',
    content: rows.map((row, i) => ({
      type: 'tableRow',
      content: Array.from({ length: width }, (_, at) => ({
        type: i ? 'tableCell' : 'tableHeader',
        content: [paragraph(row[at] ?? '', accent)]
      }))
    }))
  }
}
function toBlock(
  { kind, text, rows = [] }: DraftBlock,
  { extras, writing, videos }: Pick<DraftAssignment, 'extras' | 'writing' | 'videos'>,
  accent: string
): JSONContent | null {
  switch (kind) {
    case 'slide':
      return place(null, text)
    case 'illustration':
      return extras.illustration ? place(ILLUSTRATION_PLACE, text) : null
    case 'doctor':
      return extras.doctor ? place(CLINIC_PLACE, text) : null
    case 'youtube': {
      const video = videos.find(({ id }) => text.includes(id))
      return extras.youtube ? place(VIDEO_PLACE, video ? videoLink(video.id) : writing.channel || text) : null
    }
    default:
      return textBlock({ kind, text, rows }, accent)
  }
}
/** 이미지나 영상의 자리가 아닌 블록. 빈 것은 null */
export function textBlock({ kind, text, rows = [] }: DraftBlock, accent: string): JSONContent | null {
  if (kind === 'table') return rows.length ? table(rows, accent) : null
  if (!text.trim()) return null
  switch (kind) {
    case 'question':
    case 'group':
      return quote('marks', paragraph(plain(text), accent))
    case 'heading':
      return { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: plain(text) }] }
    case 'list':
      return {
        type: 'bulletList',
        content: lines(text).map(line => ({
          type: 'listItem',
          content: [paragraph(line.replace(/^[-•·]\s*/, ''), accent)]
        }))
      }
    default:
      return paragraph(text, accent)
  }
}
/** 인사말이 빠졌거나 다르게 쓰였으면 정해진 문장으로 바로잡는다 */
function withGreeting(blocks: DraftBlock[], greeting: string) {
  const first = blocks.findIndex(({ kind }) => kind === 'paragraph')
  if (first < 0 || blocks.some(({ text }) => text.includes(greeting))) return blocks
  const rest = blocks[first].text.replace(/^\s*안녕하(세요|십니까)[^.!?\n]*[.!?]?\s*/, '')
  return blocks.with(first, { ...blocks[first], text: `${greeting} ${rest}` })
}
/** 병원 이미지 자리에 올려 둔 이미지를 차례로 넣는다. 모자라면 남은 자리는 비워 둔다 */
function withPhotos(blocks: JSONContent[], photos: string[]) {
  const left = [...photos]
  return blocks.map(block => {
    const photo = block.attrs?.name === CLINIC_PLACE && left.shift()
    return photo ? { ...block, attrs: { name: CLINIC_PLACE, note: null, photo } } : block
  })
}
/** 거래처에서 고른 것만 원고 맨 아래에 붙인다 */
function endingsOf({ writing: { endings, order }, banners }: Pick<Assignment, 'writing' | 'banners'>) {
  return order
    .filter(id => endings[id].on)
    .flatMap(id => {
      const spot = place(ENDINGS[id].name, endings[id].link || undefined)
      const photos = banners[id] ?? []
      if (!photos.length) return [spot]
      return photos.map(photo => ({ ...spot, attrs: { ...spot.attrs, photo: photo.id } }))
    })
}
/** accent: 강조한 구절의 색 */
export function toManuscript({ title, blocks }: DraftAnswer, assignment: DraftAssignment, accent: string): JSONContent {
  const body = withGreeting(blocks, greetingOf(assignment))
    .map(block => toBlock(block, assignment, accent))
    .filter(block => block !== null)
  return {
    type: 'doc',
    content: [
      { type: 'title', content: [{ type: 'text', text: plain(title) || '제목 없음' }] },
      ...withPhotos(body, assignment.photos),
      ...endingsOf(assignment)
    ]
  }
}
