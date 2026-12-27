import { parse, textOf, toHtml } from '../model/runs'

/** 허용한 꾸밈만 남긴다 */
export const clean = (html: string) => toHtml(parse(html))
export const plain = (html: string) => textOf(parse(html))
export const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>')
/** 형광펜은 배경색으로 저장하고, 그릴 때만 글자 아래쪽 절반에 칠한다(stage.css의 --mark) */
export const withMarks = (html: string) => html.replace(/background-color:\s*([^;"]+)/g, '$&; --mark: $1')
