/** 네이버 편집기에 붙여 넣을 본문. 제목은 네이버에서 따로 쓰므로 넣지 않는다 */
import type { Node } from '@tiptap/pm/model'
import { blocksOf } from '../blocks'
import { HEADING_PX } from '../config'
import { isImage, placeName } from '../places'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const BLANK = '<p>&nbsp;</p>'

function inline(node: Node) {
  if (node.type.name === 'hardBreak') return '<br>'
  return node.marks.reduce(
    (html, { type, attrs }) => {
      if (type.name === 'bold') return `<b>${html}</b>`
      if (type.name === 'underline') return `<u>${html}</u>`
      if (type.name === 'highlight') return `<span style="background-color:${attrs.color}">${html}</span>`
      return attrs.color ? `<span style="color:${attrs.color}">${html}</span>` : html
    },
    escape(node.text ?? '')
  )
}
const joined = (node: Node, each: (child: Node) => string) => node.children.map(each).join('')
const TAGS: Record<string, string> = {
  blockquote: 'blockquote',
  bulletList: 'ul',
  orderedList: 'ol',
  listItem: 'li',
  tableRow: 'tr',
  tableHeader: 'th',
  tableCell: 'td'
}
function toHtml(node: Node): string {
  const { name } = node.type
  if (name === 'horizontalRule') return '<hr>'
  if (name === 'table') return `<table border="1"><tbody>${joined(node, toHtml)}</tbody></table>`
  if (TAGS[name]) return `<${TAGS[name]}${spans(node)}>${joined(node, toHtml)}</${TAGS[name]}>`
  const text = joined(node, inline) || '&nbsp;'
  const body = name === 'heading' ? `<b><span style="font-size:${HEADING_PX}px">${text}</span></b>` : text
  return `<p style="text-align:${node.attrs.textAlign}">${body}</p>`
}
const spans = ({ attrs: { colspan = 1, rowspan = 1 } }: Node) =>
  (colspan > 1 ? ` colspan="${colspan}"` : '') + (rowspan > 1 ? ` rowspan="${rowspan}"` : '')

/** 서식이 있는 글과 없는 글. 블록 사이는 한 줄씩 띄운다 */
function bodyOf(doc: Node) {
  let images = 0
  const parts = blocksOf(doc).map(({ node }) => {
    if (node.type.name !== 'place') return [toHtml(node), node.textBetween(0, node.content.size, '\n', '\n')]
    if (isImage(node)) images++
    const label = `[${placeName(node, images)}]`
    return [`<p style="text-align:center">${label}</p>`, label]
  })
  return { html: parts.map(([html]) => html).join(BLANK), text: parts.map(([, text]) => text).join('\n\n') }
}
export async function copyBody(doc: Node) {
  const { html, text } = bodyOf(doc)
  const blob = (type: string, value: string) => new Blob([value], { type })
  await navigator.clipboard.write([
    new ClipboardItem({ 'text/html': blob('text/html', html), 'text/plain': blob('text/plain', text) })
  ])
}
