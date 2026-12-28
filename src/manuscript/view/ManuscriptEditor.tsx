/** 원고 편집 화면 */
import { useState, type CSSProperties } from 'react'
import type { Editor, JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { useEditor } from '@tiptap/react'
import { FileClock, ListTree, PenLine, Replace } from 'lucide-react'
import { Loading } from '../../editor/view/Loading'
import { RailMenu, type RailItem } from '../../editor/view/RailMenu'
import { ReplaceForm } from '../../editor/view/ReplaceForm'
import { keepVersion } from '../../library/keep'
import { useOpenWork } from '../../library/open'
import { useSaveKey } from '../../useSaveKey'
import { useAutosave, type Holder, type Source } from '../../useAutosave'
import { findText, replaceText, showFound } from '../find'
import { EMPTY, EXTENSIONS } from '../schema'
import { useWriter } from '../../writing/useWriter'
import { BriefPanel } from '../../writing/view/BriefPanel'
import { PlanDesk } from '../../writing/view/PlanDesk'
import { useEditorDoc } from './useEditorDoc'
import { ManuscriptBar } from './ManuscriptBar'
import { OutlinePanel } from './OutlinePanel'
import { Paper } from './Paper'
import { PastPaper } from './PastPaper'
import { PastList, type Past } from './PastList'

type ManuscriptPane = 'brief' | 'outline' | 'replace' | 'versions'
const MENUS: RailItem<ManuscriptPane>[] = [
  { name: '초안', Icon: PenLine, panes: ['brief'] },
  { name: '구성', Icon: ListTree, panes: ['outline'] },
  { name: '바꾸기', Icon: Replace, panes: ['replace'] },
  { name: '버전', Icon: FileClock, panes: ['versions'] }
]

const holderOf = (editor: Editor): Holder<Node> => ({
  load: node => {
    const { doc, tr } = editor.state
    editor.view.dispatch(tr.replaceWith(0, doc.content.size, node.content).setMeta('addToHistory', false))
  },
  snapshot: () => editor.state.doc,
  subscribe: listener => {
    editor.on('update', listener)
    return () => editor.off('update', listener)
  }
})
const nodeSource = (editor: Editor, { read, write }: Source<JSONContent | undefined>): Source<Node> => ({
  read: async () => editor.schema.nodeFromJSON((await read()) ?? EMPTY),
  write: node => write(node.toJSON())
})

interface ManuscriptEditorProps {
  source: Source<JSONContent | undefined>
  /** 뒤에 남겨 둔 동안에는 false */
  active: boolean
  /** 작업의 이미지를 이 색으로 본다 */
  show: (main: string) => void
}
export function ManuscriptEditor({ source, active, show }: ManuscriptEditorProps) {
  const editor = useEditor({ extensions: EXTENSIONS, content: EMPTY })
  const { loading, problem } = useAutosave(nodeSource(editor, source), holderOf(editor))
  const [pane, setPane] = useState<ManuscriptPane>('brief')
  const [zoom, setZoom] = useState(1)
  const writer = useWriter(editor)
  const { id } = useOpenWork()
  const keep = () => void keepVersion(id, 'manuscript', editor.getJSON())
  useSaveKey(active, keep)
  /** 가운데에 원고 대신 펼친 구성안이나 지난 원고 */
  const [plan, setPlan] = useState<number | null>(null)
  const [past, setPast] = useState<Past | null>(null)
  const open = (next: ManuscriptPane) => {
    setPane(next)
    setPast(null)
    setPlan(null)
  }
  return (
    <div className="app writer" aria-busy={loading} inert={!active} style={{ '--zoom': zoom } as CSSProperties}>
      <ManuscriptBar editor={editor} problem={problem} show={show} zoom={zoom} setZoom={setZoom} />
      <RailMenu items={MENUS} pane={pane} open={open} />
      <aside className="left">
        {pane === 'brief' && <BriefPanel editor={editor} writer={writer} chosen={plan} choose={setPlan} />}
        {pane === 'outline' && <OutlinePanel editor={editor} writer={writer} />}
        {pane === 'replace' && <ReplaceInManuscript editor={editor} />}
        {pane === 'versions' && <PastList chosen={past} choose={setPast} keep={keep} />}
      </aside>
      {writer.busy && writer.busy.what !== 'part' && pane === 'brief' ? (
        <Loading label={writer.busy.label} since={writer.busy.since} stop={writer.stop} />
      ) : plan != null ? (
        <PlanDesk key={plan} index={plan} writer={writer} close={() => setPlan(null)} />
      ) : past ? (
        <PastPaper key={past.id} past={past} editor={editor} close={() => setPast(null)} />
      ) : (
        <Paper editor={editor} writer={writer} />
      )}
    </div>
  )
}

function ReplaceInManuscript({ editor }: { editor: Editor }) {
  const doc = useEditorDoc(editor)
  const [onFind] = useState(() => (word: string) => editor.view.dispatch(showFound(editor.state, word)))
  return (
    <ReplaceForm
      count={word => findText(doc, word).length}
      replace={(word, to) => editor.view.dispatch(replaceText(editor.state, word, to))}
      onFind={onFind}
    />
  )
}
