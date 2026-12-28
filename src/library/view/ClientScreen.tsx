/** 거래처 설정 메뉴: 거래처를 바꾸어도 보던 탭은 그대로 둔다 */
import { useState } from 'react'
import { shownClient, useLibrary } from '../store'
import { ClientSettings, type SettingsTab } from './client/ClientSettings'

export function ClientScreen() {
  const client = useLibrary(shownClient)
  const [tab, setTab] = useState<SettingsTab>('shared')
  return client && <ClientSettings key={client.id} client={client} tab={tab} setTab={setTab} />
}
