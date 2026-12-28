/** 원고에 들어갈 수 있는 것들. 제목 하나와 그 아래의 블록으로 이루어진다 */
import { Extension, Node, mergeAttributes, type JSONContent } from '@tiptap/core'
import { Blockquote } from '@tiptap/extension-blockquote'
import { HardBreak } from '@tiptap/extension-hard-break'
import { Heading } from '@tiptap/extension-heading'
import { Highlight } from '@tiptap/extension-highlight'
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table'
import { TextAlign } from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { DEFAULT_ALIGN, QUOTES } from './config'
import { leaveTitle } from './commands'
import { finder } from './find'
import { pasting } from './paste'
import { placeName } from './places'
import { targeting } from './target'
import { PlaceView } from './view/PlaceView'

const Manuscript = Node.create({ name: 'doc', topNode: true, content: 'title (block | place)+' })

const Title = Node.create({
  name: 'title',
  content: 'text*',
  marks: '',
  parseHTML: () => [{ tag: 'h1[data-title]' }],
  renderHTML: () => ['h1', { 'data-title': '' }, 0],
  addKeyboardShortcuts: () => ({ Enter: ({ editor }) => leaveTitle(editor) })
})

/** 소제목은 한 단계뿐이다. 다른 곳에서 가져온 제목들도 소제목이 된다 */
const Subheading = Heading.extend({
  parseHTML: () => [1, 2, 3, 4, 5, 6].map(level => ({ tag: `h${level}:not([data-title])`, attrs: { level: 2 } }))
}).configure({ levels: [2] })

/** auto: 모바일에 맞춰 넣은 줄 바꿈 */
const Break = HardBreak.extend({
  addAttributes: () => ({
    auto: {
      default: false,
      parseHTML: el => el.dataset.auto != null,
      renderHTML: ({ auto }) => (auto ? { 'data-auto': '' } : {})
    }
  })
})

const Quote = Blockquote.extend({
  content: 'paragraph+',
  addAttributes: () => ({
    look: {
      default: QUOTES[0].look,
      parseHTML: el => el.dataset.look ?? QUOTES[0].look,
      renderHTML: ({ look }) => ({ 'data-look': look })
    }
  })
})

/** 이미지나 지도가 들어갈 자리. 이름이 없으면 이미지 */
const Place = Node.create({
  name: 'place',
  group: 'place',
  atom: true,
  draggable: true,
  addAttributes: () => ({
    name: {
      default: null,
      parseHTML: el => el.dataset.place || null,
      renderHTML: ({ name }) => ({ 'data-place': name ?? '' })
    },
    /** 그 자리에 담을 내용. 초안이 적어 두고, 내보내지 않는다 */
    note: {
      default: null,
      parseHTML: el => el.dataset.note ?? null,
      renderHTML: ({ note }) => ({ 'data-note': note })
    },
    /** 이 자리에 넣은 병원 이미지의 id */
    photo: {
      default: null,
      parseHTML: el => el.dataset.photo ?? null,
      renderHTML: ({ photo }) => ({ 'data-photo': photo })
    }
  }),
  parseHTML: () => [{ tag: 'div[data-place]' }],
  renderHTML: ({ node, HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes), `[${placeName(node, 1)}]`],
  addNodeView: () => ReactNodeViewRenderer(PlaceView)
})

export const EXTENSIONS = [
  Manuscript,
  Title,
  StarterKit.configure({
    document: false,
    heading: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    strike: false,
    italic: false,
    link: false,
    hardBreak: false,
    trailingNode: false,
    dropcursor: { class: 'drop-line', color: false, width: 2 }
  }),
  Break,
  Subheading,
  Quote,
  Place,
  TableKit.configure({ table: { resizable: false }, tableCell: false, tableHeader: false }),
  TableCell.extend({ content: 'paragraph+' }),
  TableHeader.extend({ content: 'paragraph+' }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ['heading', 'paragraph'], defaultAlignment: DEFAULT_ALIGN }),
  Extension.create({ name: 'manuscriptTools', addProseMirrorPlugins: () => [finder(), pasting(), targeting()] })
]
export const EMPTY: JSONContent = { type: 'doc', content: [{ type: 'title' }, { type: 'paragraph' }] }
