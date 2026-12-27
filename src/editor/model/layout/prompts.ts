/** 새 슬라이드의 빈자리에 넣는 글. 모든 레이아웃이 함께 쓴다 */
import type { Content, Field, Item } from '../content'

export const PROMPTS: Content = {
  lead: '소제목을 입력해 주세요',
  title: '제목을 입력해 주세요',
  sub: '설명을 입력해 주세요',
  foot: '맺음말을 입력해 주세요',
  tag: '분류',
  by: '이름',
  headA: '첫째',
  headB: '둘째',
  headC: '셋째'
}
/** cells: 표처럼 좁은 칸이 이어지면 짧게 쓴다 */
export function itemPrompts(i: number, cells = false): Item {
  const text = cells ? '내용' : '내용을 입력해 주세요'
  return { icon: 'Check', mark: 'Circle', title: `항목 ${i + 1}`, body: text, extra: text, more: text }
}
/** 레이아웃을 처음 넣었을 때의 내용. 항목은 개수나 저마다의 아이콘으로 적고, 글은 배치할 때 채운다 */
export function prompts(fields: Field[], items: number | Item[] = 0): Content {
  return {
    ...Object.fromEntries(fields.map(f => [f, PROMPTS[f]])),
    items: typeof items === 'number' ? Array.from({ length: items }, () => ({})) : items
  }
}
const texts = new Set<unknown>(Object.values(PROMPTS))
/** 아직 아무것도 쓰지 않은 자리의 글 */
export const isPrompt = (html: string) => texts.has(html)
