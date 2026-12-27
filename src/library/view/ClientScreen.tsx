/** 거래처 메뉴: 왼쪽에서 거래처를 고르고 그 설정을 정한다 */
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { IconButton, PaneHead } from '../../editor/view/fields'
import { goClient } from '../place'
import { addClient, useLibrary } from '../store'
import { ClientSettings, type SettingsTab } from './client/ClientSettings'

export function ClientScreen({ id }: { id: string | null }) {
  const clients = useLibrary(s => s.clients)
  const [tab, setTab] = useState<SettingsTab>('shared')
  const client = clients.find(c => c.id === id) ?? clients[0]
  return (
    <>
      <aside className="left">
        <PaneHead title="거래처">
          <IconButton label="거래처 추가" onClick={addClient}>
            <Plus size={16} />
          </IconButton>
        </PaneHead>
        <nav className="scroll side-list" aria-label="거래처">
          {clients.map(({ id, name }) => (
            <button key={id} aria-pressed={client.id === id} onClick={() => goClient(id)}>
              <span>{name}</span>
            </button>
          ))}
        </nav>
      </aside>
      {client && <ClientSettings key={client.id} client={client} tab={tab} setTab={setTab} />}
    </>
  )
}
