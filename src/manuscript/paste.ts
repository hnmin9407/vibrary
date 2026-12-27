/** 다른 곳에서 가져온 글은 짜임새와 굵기, 밑줄만 남기고 모양은 이 원고를 따른다 */
import { DOMParser as ModelParser, Slice, type Schema } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { placeIn } from './places'

const KEPT_STYLES = ['font-weight', 'text-decoration', 'text-decoration-line']
/** 원고 편집기에서 복사한 글에 붙는 표시 */
const OWN = 'data-pm-slice'

function tidy(body: HTMLElement) {
  // 구글 문서는 글 전체를 굵지 않은 <b>로 감싼다
  for (const b of body.querySelectorAll('b')) if (b.style.fontWeight === 'normal') b.replaceWith(...b.childNodes)
  for (const el of body.querySelectorAll<HTMLElement>('[style], [align]')) {
    const kept = KEPT_STYLES.map(name => [name, el.style.getPropertyValue(name)] as const)
    el.removeAttribute('style')
    el.removeAttribute('align')
    for (const [name, value] of kept) if (value) el.style.setProperty(name, value)
  }
  for (const p of body.querySelectorAll('p')) {
    const name = placeIn(p.textContent)
    if (name !== undefined) {
      const place = document.createElement('div')
      place.dataset.place = name
      p.replaceWith(place)
      // 문단 사이를 띄우려고 넣은 빈 줄. 이 원고에서는 문단이 저절로 떨어진다
    } else if (!p.textContent.trim() && !p.closest('td, th, li')) p.remove()
  }
  return body
}
/** 빈 줄은 문단을, 줄 바꿈 하나는 줄을 나눈다 */
function fromText(text: string) {
  const body = document.createElement('body')
  for (const part of text.split(/\r?\n[^\S\n]*(?:\r?\n[^\S\n]*)+/)) {
    const p = document.createElement('p')
    part.split(/\r?\n/).forEach((line, i) => p.append(...(i ? [document.createElement('br')] : []), line))
    body.append(p)
  }
  return body
}
export const pasting = () =>
  new Plugin({
    props: {
      transformPastedHTML: html =>
        html.includes(OWN) ? html : tidy(new DOMParser().parseFromString(html, 'text/html').body).innerHTML,
      clipboardTextParser: (text, $context) => {
        const parser = ModelParser.fromSchema($context.doc.type.schema as Schema)
        // 양 끝의 문단이 앞뒤의 글과 이어지게 연다
        return Slice.maxOpen(parser.parseSlice(tidy(fromText(text)), { preserveWhitespace: true }).content)
      }
    }
  })
