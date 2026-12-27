/** 원고의 서식 단추들 */
import type { ReactNode } from 'react'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  Heading,
  Highlighter,
  ImagePlus,
  List,
  ListOrdered,
  Minus,
  Quote,
  Table,
  Underline
} from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { MenuButton, type MenuItem } from '../../editor/view/Menu'
import { insertBlock, toggleQuote } from '../commands'
import { HIGHLIGHT_COLORS, NEW_TABLE, PLACES, QUOTES, TEXT_COLORS } from '../config'
import { SwatchButton } from './SwatchButton'

const ICON = 17
const ALIGNS = [
  { align: 'left', name: '왼쪽', Icon: AlignLeft },
  { align: 'center', name: '가운데', Icon: AlignCenter },
  { align: 'right', name: '오른쪽', Icon: AlignRight }
]
const look = ({ editor }: { editor: Editor }) => ({
  bold: editor.isActive('bold'),
  underline: editor.isActive('underline'),
  heading: editor.isActive('heading'),
  bulletList: editor.isActive('bulletList'),
  orderedList: editor.isActive('orderedList'),
  quote: editor.isActive('blockquote') ? (editor.getAttributes('blockquote').look as string) : null,
  table: editor.isActive('table'),
  align: ALIGNS.find(({ align }) => editor.isActive({ textAlign: align }))?.align,
  color: (editor.getAttributes('textStyle').color as string | undefined) ?? null,
  highlight: (editor.getAttributes('highlight').color as string | undefined) ?? null
})

interface FormatBarProps {
  editor: Editor
  /** 끝에 붙는 단추들 */
  children: ReactNode
}
export function FormatBar({ editor, children }: FormatBarProps) {
  const now = useEditorState({ editor, selector: look })
  const chain = () => editor.chain().focus()
  const inTable: MenuItem[][] = [
    [
      { name: '아래에 줄 넣기', run: () => chain().addRowAfter().run() },
      { name: '오른쪽에 칸 넣기', run: () => chain().addColumnAfter().run() }
    ],
    [
      { name: '줄 지우기', run: () => chain().deleteRow().run() },
      { name: '칸 지우기', run: () => chain().deleteColumn().run() },
      { name: '표 지우기', run: () => chain().deleteTable().run() }
    ]
  ]
  return (
    <div className="format" role="toolbar" aria-label="서식">
      <Group>
        <IconButton label="소제목" on={now.heading} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
          <Heading size={ICON} />
        </IconButton>
        <IconButton label="굵게" on={now.bold} onClick={() => chain().toggleBold().run()}>
          <Bold size={ICON} />
        </IconButton>
        <IconButton label="밑줄" on={now.underline} onClick={() => chain().toggleUnderline().run()}>
          <Underline size={ICON} />
        </IconButton>
        <SwatchButton
          label="글자색"
          Icon={Baseline}
          value={now.color}
          colors={TEXT_COLORS}
          set={color => (color ? chain().setColor(color) : chain().unsetColor()).run()}
        />
        <SwatchButton
          label="형광펜"
          Icon={Highlighter}
          value={now.highlight}
          colors={HIGHLIGHT_COLORS}
          set={color => (color ? chain().setHighlight({ color }) : chain().unsetHighlight()).run()}
        />
      </Group>
      <Group>
        {ALIGNS.map(({ align, name, Icon }) => (
          <IconButton
            key={align}
            label={name}
            on={now.align === align}
            onClick={() => chain().setTextAlign(align).run()}
          >
            <Icon size={ICON} />
          </IconButton>
        ))}
        <IconButton label="목록" on={now.bulletList} onClick={() => chain().toggleBulletList().run()}>
          <List size={ICON} />
        </IconButton>
        <IconButton label="번호 목록" on={now.orderedList} onClick={() => chain().toggleOrderedList().run()}>
          <ListOrdered size={ICON} />
        </IconButton>
      </Group>
      <Group>
        <FormatMenu
          label="인용구"
          on={!!now.quote}
          groups={[
            QUOTES.map(({ look, name }) => ({ name, on: now.quote === look, run: () => toggleQuote(editor, look) }))
          ]}
        >
          <Quote size={ICON} />
        </FormatMenu>
        {now.table ? (
          <FormatMenu label="표" on groups={inTable}>
            <Table size={ICON} />
          </FormatMenu>
        ) : (
          <IconButton label="표" onClick={() => insertBlock(editor, NEW_TABLE)}>
            <Table size={ICON} />
          </IconButton>
        )}
        <IconButton label="구분선" onClick={() => insertBlock(editor, { type: 'horizontalRule' })}>
          <Minus size={ICON} />
        </IconButton>
        <FormatMenu
          label="자리 넣기"
          groups={[
            [{ name: '이미지', run: () => insertBlock(editor, { type: 'place' }) }],
            PLACES.map(name => ({ name, run: () => insertBlock(editor, { type: 'place', attrs: { name } }) }))
          ]}
        >
          <ImagePlus size={ICON} />
        </FormatMenu>
      </Group>
      <Group>{children}</Group>
    </div>
  )
}

const Group = ({ children }: { children: ReactNode }) => <div>{children}</div>

interface FormatMenuProps {
  label: string
  on?: boolean
  groups: MenuItem[][]
  children: ReactNode
}
const FormatMenu = ({ on, ...rest }: FormatMenuProps) => <MenuButton className={on ? 'ib on' : 'ib'} tip {...rest} />
