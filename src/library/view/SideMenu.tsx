/** 바깥 틀의 왼쪽 메뉴: 거래처를 고르고, 그 거래처의 블로그와 설정을 연다 */
import { Settings2 } from 'lucide-react'
import { goClient, goLibrary } from '../place'
import { library, openFolder, search, shownClient, useLibrary } from '../store'
import { AccountRow } from './AccountRow'
import { BlogMenu } from './BlogMenu'
import { ClientSwitch } from './ClientSwitch'
import { SearchField } from './SearchField'
import { SideRow } from './SideRow'

export type Screen = 'blog' | 'client' | 'settings'

export function SideMenu({ screen }: { screen: Screen }) {
  const client = useLibrary(shownClient)
  return (
    <aside
      className="side-menu"
      onBlur={e => {
        // 비운 채 메뉴를 벗어나면 검색을 닫는다
        if (library().find === '' && !e.currentTarget.contains(e.relatedTarget)) search(null)
      }}
    >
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
        {client && <SearchField />}
      </header>
      <ClientSwitch
        client={client}
        chosen={() => {
          if (screen === 'settings') goLibrary()
        }}
      />
      <nav aria-label="메뉴">
        {client && (
          <>
            <SideRow Icon={Settings2} name="거래처 설정" on={screen === 'client'} onClick={goClient} />
            <BlogMenu client={client} open={screen === 'blog'} />
          </>
        )}
      </nav>
      <footer>
        <AccountRow />
      </footer>
    </aside>
  )
}
