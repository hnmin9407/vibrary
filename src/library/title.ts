/** 작업의 제목과, 마지막으로 고친 쪽 */
import { isPrompt } from '../editor/model/layout'
import { plain } from '../editor/richtext'
import { titleIn } from '../manuscript/title'
import type { Part, Work } from '../storage/records'

const UNTITLED = '제목 없음'
/** 직접 쓴 제목이 없으면 원고의 제목, 그것도 없으면 첫 슬라이드에 쓴 제목 */
export function titleOf({
  title,
  manuscript,
  doc,
  unstarted
}: Pick<Work, 'title' | 'manuscript' | 'doc' | 'unstarted'>) {
  const first = !unstarted && doc.slides[0].els.find(e => e.type === 'text' && e.slot === 'title')
  const text =
    first && first.type === 'text' && !isPrompt(first.html) ? plain(first.html).replace(/\s+/g, ' ').trim() : ''
  return title ?? (titleIn(manuscript) || text || UNTITLED)
}

/** 마지막으로 고친 쪽 */
export const lastPart = ({ savedAt }: Work): Part =>
  (savedAt?.manuscript ?? 0) > (savedAt?.doc ?? 0) ? 'manuscript' : 'doc'
