import type { Content, Item } from '../content'
import type { Slide } from '../types'
import { parse, slice, textOf, toHtml } from '../runs'

/** 찾은 글을 바꾼다. 꾸밈은 찾은 글의 첫 글자를 따른다 */
function replaceIn(html: string, find: string, to: string) {
  let runs = parse(html)
  let count = 0
  for (let at = textOf(runs).lastIndexOf(find); at >= 0; at = at ? textOf(runs).lastIndexOf(find, at - 1) : -1) {
    const [{ s }] = slice(runs, at, at + 1)
    runs = [...slice(runs, 0, at), { t: to, s }, ...slice(runs, at + find.length)]
    count++
  }
  return { html: count ? toHtml(runs) : html, count }
}
/** 보관한 내용의 글도 함께 바꾼다 */
const replaceContent = <T extends Content | Item>(content: T, find: string, to: string): T =>
  JSON.parse(JSON.stringify(content), (key, value: unknown) =>
    typeof value === 'string' && !['src', 'icon', 'mark'].includes(key) ? replaceIn(value, find, to).html : value
  ) as T

const replaceAside = (aside: Slide['aside'], find: string, to: string) =>
  aside &&
  Object.fromEntries(
    Object.entries(aside).map(([field, kept]) => [field, { ...kept, html: replaceIn(kept.html, find, to).html }])
  )

export const countText = (slides: Slide[], find: string) =>
  find
    ? slides
        .flatMap(s => s.els)
        .reduce((n, e) => n + (e.type === 'text' ? textOf(parse(e.html)).split(find).length - 1 : 0), 0)
    : 0
export const replaceText = (s: Slide, find: string, to: string): Slide =>
  countText([s], find)
    ? {
        ...s,
        els: s.els.map(e => (e.type === 'text' ? { ...e, html: replaceIn(e.html, find, to).html } : e)),
        spare: replaceContent(s.spare, find, to),
        aside: replaceAside(s.aside, find, to),
        asideItems: s.asideItems?.map(kept => ({ ...kept, content: replaceContent(kept.content, find, to) }))
      }
    : s
