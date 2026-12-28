/** 바깥 틀의 왼쪽 메뉴: 거래처를 고르고, 그 거래처의 블로그와 설정을 연다 */
import { Cross, Moon, Settings, Sun } from 'lucide-react'
import { useScreenMode } from '../../screenMode'
import { goClient, goLibrary, goSettings } from '../place'
import { openFolder, shownClient, useLibrary } from '../store'
import { AccountRow } from './AccountRow'
import { BlogMenu } from './BlogMenu'
import { ClientSwitch } from './ClientSwitch'
import { SideRow } from './SideRow'

export type Screen = 'blog' | 'client' | 'settings'

export function SideMenu({ screen }: { screen: Screen }) {
  const client = useLibrary(shownClient)
  const [mode, setMode] = useScreenMode()
  const dark = mode === 'dark'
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
      <nav aria-label="메뉴">
        {client && (
          <>
            <BlogMenu client={client} open={screen === 'blog'} />
            <SideRow Icon={Cross} name="거래처 설정" on={screen === 'client'} onClick={goClient} />
          </>
        )}
      </nav>
      <footer>
        <SideRow
          Icon={dark ? Sun : Moon}
          name={dark ? '밝은 화면' : '어두운 화면'}
          onClick={() => setMode(dark ? 'light' : 'dark')}
        />
        <SideRow Icon={Settings} name="설정" on={screen === 'settings'} onClick={goSettings} />
        <AccountRow />
      </footer>
    </aside>
  )
}
