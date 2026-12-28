/** 바깥 틀의 왼쪽 메뉴: 거래처를 고르고, 그 거래처의 블로그와 설정을 연다 */
import { Search, Settings2 } from 'lucide-react'
import { goClient, goLibrary } from '../place'
import { openFolder, search, shownClient, useLibrary } from '../store'
import { AccountRow } from './AccountRow'
import { BlogMenu } from './BlogMenu'
import { ClientSwitch } from './ClientSwitch'
import { SideRow } from './SideRow'

export type Screen = 'blog' | 'client' | 'settings'

export function SideMenu({ screen }: { screen: Screen }) {
  const client = useLibrary(shownClient)
  const find = useLibrary(s => s.find)
  return (
    <aside className="side-menu">
      <header>
        <button
          className="brand"
          aria-label="보관함"
          onClick={() => {
            openFolder(null)
            goLibrary()
          }}
        >
          Vibrary <small>STUDIO</small>
        </button>
      </header>
      <ClientSwitch
        client={client}
        chosen={() => {
          if (screen === 'settings') goLibrary()
        }}
      />
      {client && (
        <label className="field boxed side-search">
          <Search size={16} />
          <input
            aria-label="작업 찾기"
            placeholder="검색"
            value={find}
            onChange={e => {
              search(e.target.value)
              if (screen !== 'blog') goLibrary()
            }}
          />
        </label>
      )}
      <nav aria-label="메뉴">
        {client && (
          <>
            <BlogMenu client={client} open={screen === 'blog'} />
            <SideRow Icon={Settings2} name="거래처 설정" on={screen === 'client'} onClick={goClient} />
          </>
        )}
      </nav>
      <footer>
        <AccountRow />
      </footer>
    </aside>
  )
}
