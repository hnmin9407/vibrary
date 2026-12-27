/** 보관함 왼쪽의 거래처 */
import { show, type Client, type Work } from '../store'

interface ClientListProps {
  /** 모두 보는 줄의 이름 */
  all: string
  clients: Client[]
  works: Work[]
  shown: string | null
  /** 폴더에서 끌고 온 작업이 위에 있는 거래처 */
  over: string | null
}
export function ClientList({ all, clients, works, shown, over }: ClientListProps) {
  return (
    <nav className="scroll side-list" aria-label="거래처">
      <button aria-pressed={!shown} onClick={() => show(null)}>
        <span>{all}</span>
        <em>{works.length}</em>
      </button>
      {clients.map(({ id, name }) => (
        <button key={id} aria-pressed={shown === id} data-spot={id} data-over={over === id} onClick={() => show(id)}>
          <span>{name}</span>
          <em>{works.filter(w => w.clientId === id).length}</em>
        </button>
      ))}
    </nav>
  )
}
