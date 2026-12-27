import type { JSONContent } from '@tiptap/core'

/** 저장한 원고의 제목 */
export const titleIn = (manuscript?: JSONContent) =>
  (manuscript?.content?.[0].content ?? [])
    .map(({ text }) => text)
    .join('')
    .trim()

/** 글도 넣은 것도 없는 원고 */
export const isBlank = (node?: JSONContent): boolean =>
  !node || (!node.text?.trim() && node.type !== 'place' && (node.content ?? []).every(isBlank))
