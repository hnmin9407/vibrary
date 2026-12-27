/** 거래처 하나의 설정 */
import { themeVars } from '../../../editor/model/theme'
import { useEditor } from '../../../editor/store'
import { Tabs } from '../../../editor/view/Tabs'
import { ScopeContext } from '../../../editor/view/useDesign'
import { dropDraft, saveDraft, useDesignDraft, useDraft } from '../../draft'
import { removeClient, useLibrary, type Client } from '../../store'
import { RemoveButton } from '../RemoveButton'
import { SaveBar } from '../SaveBar'
import { ClinicBlock } from './ClinicBlock'
import { EndingsBlock } from './EndingsBlock'
import { ImageBlock } from './ImageBlock'
import { WritingBlock } from './WritingBlock'

/** 공통에는 병원 정보를, 메뉴마다의 탭에는 그 메뉴에서 쓰는 것을 둔다 */
export type SettingsTab = 'shared' | 'blog'
const TABS: { value: SettingsTab; name: string }[] = [
  { value: 'shared', name: '공통' },
  { value: 'blog', name: '블로그' }
]

interface ClientSettingsProps {
  client: Client
  tab: SettingsTab
  setTab: (tab: SettingsTab) => void
}
export function ClientSettings({ client: saved, tab, setTab }: ClientSettingsProps) {
  const draft = useDraft(saved.id)
  const client = { ...saved, ...draft }
  const loading = useDesignDraft(client)
  const theme = useEditor(s => s.doc.theme)
  const count = useLibrary(s => s.works.filter(w => w.clientId === client.id).length)
  const remove = () => {
    dropDraft(client.id)
    return removeClient(client.id)
  }
  return (
    <main className="settings scroll" aria-busy={loading} style={themeVars(theme)}>
      <header>
        <h2>{saved.name}</h2>
        <RemoveButton
          label="거래처 지우기"
          again={count ? `한 번 더 누르면 작업 ${count}개도 삭제됩니다` : undefined}
          remove={remove}
        />
      </header>
      <Tabs tabs={TABS} value={tab} set={setTab} />
      {!loading && (
        <ScopeContext value="all">
          {tab === 'shared' ? (
            <ClinicBlock client={client} />
          ) : (
            <>
              <WritingBlock client={client} />
              <EndingsBlock client={client} />
              <ImageBlock />
            </>
          )}
        </ScopeContext>
      )}
      <SaveBar unsaved={!!draft} disabled={loading} save={() => saveDraft(client.id)} />
    </main>
  )
}
