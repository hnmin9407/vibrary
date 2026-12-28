/** 글을 쓰기 전에 정하는 것과 구성안들 */
import type { Editor } from '@tiptap/core'
import { toast } from '../../editor/store'
import { PaneHead } from '../../editor/view/fields'
import { PanelContext } from '../../editor/view/folds'
import { Section } from '../../editor/view/Section'
import { useEditorDoc } from '../../manuscript/view/useEditorDoc'
import { useOpenClient, useOpenWork } from '../../library/open'
import { editBrief } from '../../library/store'
import { extrasOf, writingOf } from '../assignment'
import { NEW_BRIEF } from '../config'
import type { Brief } from '../types'
import type { Writer } from '../useWriter'
import { AskAgain } from './AskAgain'
import { ExtraToggles } from './ExtraToggles'
import { TextBox } from '../../editor/view/TextBox'

const FIELDS: { name: 'topic' | 'keyword' | 'opinion'; label: string; required?: boolean }[] = [
  { name: 'keyword', label: '키워드', required: true },
  { name: 'topic', label: '주제' },
  { name: 'opinion', label: '원장 의견' }
]
interface BriefPanelProps {
  editor: Editor
  writer: Writer
  /** 가운데에 펼친 구성안의 차례 */
  chosen: number | null
  choose: (index: number | null) => void
}
export function BriefPanel({ editor, writer, chosen, choose }: BriefPanelProps) {
  const { id, brief = NEW_BRIEF } = useOpenWork()
  const client = useOpenClient()
  const written = useEditorDoc(editor).textContent.trim()
  const { used } = brief
  const { busy } = writer
  const set = (patch: Partial<Brief>) => editBrief(id, patch)
  const make = async () => {
    if (!brief.keyword.trim()) return toast('키워드가 비어 있음')
    choose(null)
    if (await writer.makePlans()) choose(0)
  }
  return (
    <PanelContext value="brief">
      <PaneHead title="초안" />
      <div className="scroll">
        <Section open title="이번 글">
          {FIELDS.map(({ name, ...field }) => (
            <TextBox key={name} named {...field} value={brief[name]} set={text => set({ [name]: text })} />
          ))}
          <ExtraToggles
            value={extrasOf(client, brief)}
            youtube={writingOf(client).extras.youtube}
            set={patch => set({ extras: { ...brief.extras, ...patch } })}
          />
          <button className="btn" disabled={!!writer.busy} onClick={make}>
            구성안 만들기
          </button>
        </Section>
        {brief.plans.length > 0 && (
          <Section open title="구성안">
            <ul className="outline">
              {brief.plans.map(({ angle }, i) => (
                <li key={i}>
                  <button
                    disabled={!!writer.busy}
                    aria-pressed={i === chosen}
                    onClick={() => choose(i === chosen ? null : i)}
                  >
                    {angle}
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {written && (
          <Section open title="원고">
            <AskAgain
              label="원고 생성"
              since={busy && (busy.what === 'draft' || busy.what === 'whole') ? busy.since : undefined}
              stop={writer.stop}
              again={used ? () => writer.writeDraft(used) : undefined}
              fix={writer.rewriteAll}
            />
          </Section>
        )}
      </div>
    </PanelContext>
  )
}
