/** 원고를 .docx로 만든다. 블록 사이는 빈 줄로 띄운다 */
import * as D from 'docx'
import type { Node } from '@tiptap/pm/model'
import type { Picture, Theme } from '../../editor/model/theme'
import type { Client } from '../../library/store'
import { blocksOf } from '../blocks'
import { DOCX, type QuoteLook } from '../config'
import { shareable } from '../../storage/imageFile'
import { isImage, photoFor, placeName } from '../places'

/** 글자 크기는 반 포인트, 나머지 길이는 1/20포인트로 적는다 */
const HALF_POINTS = 2
const INDENT = 360
const LIST = 'list'
const ALIGN = {
  left: D.AlignmentType.LEFT,
  center: D.AlignmentType.CENTER,
  right: D.AlignmentType.RIGHT,
  justify: D.AlignmentType.JUSTIFIED
}
const hex = (color?: string) => color?.slice(1)
const LINE = { style: D.BorderStyle.SINGLE, size: 8, space: 8, color: hex(DOCX.line) }
const BLANK = () => new D.Paragraph({})

function runs(node: Node, bold: boolean) {
  return node.children.map(child => {
    if (child.type.name === 'hardBreak') return new D.TextRun({ break: 1 })
    const mark = (name: string) => child.marks.find(m => m.type.name === name)
    const back = hex(mark('highlight')?.attrs.color)
    return new D.TextRun({
      text: child.text,
      bold: bold || !!mark('bold'),
      underline: mark('underline') && {},
      color: hex(mark('textStyle')?.attrs.color),
      shading: back ? { type: D.ShadingType.CLEAR, fill: back } : undefined
    })
  })
}
const paragraph = (node: Node, more: D.IParagraphOptions = {}, bold = node.type.name === 'heading') =>
  new D.Paragraph({
    alignment: ALIGN[node.attrs.textAlign as keyof typeof ALIGN],
    heading: node.type.name === 'heading' ? D.HeadingLevel.HEADING_2 : undefined,
    children: runs(node, bold),
    ...more
  })

const QUOTE: Record<QuoteLook, D.IParagraphOptions> = {
  marks: { indent: { left: INDENT, right: INDENT }, border: { top: LINE, bottom: LINE } },
  line: { indent: { left: INDENT }, border: { left: LINE } },
  frame: { indent: { left: INDENT, right: INDENT }, border: { top: LINE, right: LINE, bottom: LINE, left: LINE } }
}
const cell = (node: Node) => {
  const head = node.type.name === 'tableHeader'
  return new D.TableCell({
    columnSpan: node.attrs.colspan,
    rowSpan: node.attrs.rowspan,
    shading: head ? { type: D.ShadingType.CLEAR, fill: hex(DOCX.head) } : undefined,
    children: node.children.map(p => paragraph(p, {}, head))
  })
}
/** instance: 번호를 새로 시작하는 목록마다 다른 수 */
function listItems(list: Node, instance: number, level = 0): D.Paragraph[] {
  const mark =
    list.type.name === 'bulletList' ? { bullet: { level } } : { numbering: { reference: LIST, level, instance } }
  return list.children.flatMap(item =>
    item.children.flatMap((child, i) => {
      if (child.type.name.endsWith('List')) return listItems(child, instance, level + 1)
      return paragraph(child, i ? { indent: { left: INDENT * (level + 1) } } : mark)
    })
  )
}
function toDocx(node: Node, index: number): (D.Paragraph | D.Table)[] {
  switch (node.type.name) {
    case 'horizontalRule':
      return [new D.Paragraph({ border: { bottom: LINE } })]
    case 'blockquote':
      return node.children.map(p => paragraph(p, QUOTE[node.attrs.look as QuoteLook]))
    case 'bulletList':
    case 'orderedList':
      return listItems(node, index)
    case 'table':
      return [
        new D.Table({
          width: { size: 100, type: D.WidthType.PERCENTAGE },
          rows: node.children.map(row => new D.TableRow({ children: row.children.map(cell) }))
        })
      ]
    default:
      return [paragraph(node)]
  }
}
const LEVELS = [0, 1, 2, 3].map(level => ({
  level,
  format: D.LevelFormat.DECIMAL,
  text: `%${level + 1}.`,
  style: { paragraph: { indent: { left: INDENT * (level + 1), hanging: INDENT } } }
}))

function picture({ src, w, h }: Picture) {
  const width = Math.min(w, DOCX.picture)
  const [head, data] = src.split(',')
  return new D.ImageRun({
    type: head.includes('image/png') ? 'png' : 'jpg',
    data: Uint8Array.from(atob(data), c => c.charCodeAt(0)),
    transformation: { width, height: Math.round((h * width) / w) }
  })
}
/** client, theme: 올려 둔 이미지를 읽을 거래처와 작업의 디자인 */
export async function docxOf(doc: Node, client: Client, theme: Theme) {
  const title = doc.firstChild!.textContent
  let images = 0
  const given = blocksOf(doc)
  const photos = await Promise.all(
    given.map(async ({ node }) => {
      const photo = photoFor(node, client, theme)
      return photo && { ...photo, src: await shareable(photo.src) }
    })
  )
  const blocks = given.flatMap(({ node }, i) => {
    if (node.type.name !== 'place') return [...toDocx(node, i), BLANK()]
    if (isImage(node)) images++
    const label = placeName(node, images)
    const photo = photos[i]
    const run = isImage(node) ? { text: `[${label}]` } : { text: label, color: hex(DOCX.place) }
    return [
      new D.Paragraph({ alignment: ALIGN.center, children: [photo ? picture(photo) : new D.TextRun(run)] }),
      BLANK()
    ]
  })
  const heading = new D.Paragraph({
    alignment: ALIGN.center,
    children: [new D.TextRun({ text: title, bold: true, size: DOCX.title * HALF_POINTS })]
  })
  const plain = { font: DOCX.font, size: DOCX.body * HALF_POINTS }
  return D.Packer.toBlob(
    new D.Document({
      title,
      styles: { default: { document: { run: plain }, heading2: { run: { ...plain, bold: true, color: '000000' } } } },
      numbering: { config: [{ reference: LIST, levels: LEVELS }] },
      sections: [{ children: [heading, BLANK(), ...blocks] }]
    })
  )
}
