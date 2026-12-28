/** 왼쪽 메뉴의 맨 위: 지금 거래처를 보이고, 누르면 다른 거래처를 고른다 */
import { ChevronsUpDown, Plus } from 'lucide-react'
import { mainsOf, prefersWhite } from '../../editor/model/theme'
import { MenuButton } from '../../editor/view/Menu'
import { addClient, show, useLibrary, type Client } from '../store'

interface ClientSwitchProps {
  /** 거래처가 하나도 없으면 없음 */
  client?: Client
  /** 거래처를 고른 뒤에 할 일 */
  chosen: () => void
}
export function ClientSwitch({ client, chosen }: ClientSwitchProps) {
  const clients = useLibrary(s => s.clients)
  if (!client)
    return (
      <button className="boxed client-switch" onClick={addClient}>
        <i>
          <Plus size={16} />
        </i>
        <span>거래처 추가</span>
      </button>
    )
  const choices = clients.map(({ id, name }) => ({
    name,
    on: id === client.id,
    run: () => {
      show(id)
      chosen()
    }
  }))
  return (
    <MenuButton
      label="거래처 고르기"
      className="boxed client-switch"
      groups={[choices, [{ name: '거래처 추가', Icon: Plus, run: addClient }]]}
    >
      <ClientMark client={client} />
      <span>{client.name}</span>
      <ChevronsUpDown size={14} />
    </MenuButton>
  )
}
/** 거래처의 로고. 없으면 메인색에 이름의 첫 글자 */
function ClientMark({ client: { name, theme } }: { client: Client }) {
  const [main] = mainsOf(theme)
  if (theme.logo)
    return (
      <i className="logo">
        <img src={theme.logo.src} alt="" />
      </i>
    )
  return (
    <i style={{ background: main }} data-bright={!prefersWhite(main)} aria-hidden="true">
      {[...name][0]}
    </i>
  )
}
