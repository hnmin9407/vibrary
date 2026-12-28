/** 왼쪽 메뉴의 맨 아래: 로그인한 계정과 서버에 저장하고 있는지. 거래처와 상관없는 메뉴는 더 보기에 있다 */
import { EllipsisVertical, LogOut, Monitor, Moon, Settings, Sun } from 'lucide-react'
import { signOut, useSession } from '../../cloud/session'
import { MenuButton } from '../../editor/view/Menu'
import { useScreenMode } from '../../screenMode'
import { goSettings } from '../place'

export function AccountRow() {
  const { email, failing } = useSession()
  const [mode, setMode] = useScreenMode()
  const dark = mode === 'dark'
  // 로그인 없이 쓰면 이 PC에만 저장한다
  const name = email?.split('@')[0] ?? '이 PC'
  const menu = [
    [
      {
        name: dark ? '밝은 화면' : '어두운 화면',
        Icon: dark ? Sun : Moon,
        run: () => setMode(dark ? 'light' : 'dark')
      },
      { name: '설정', Icon: Settings, run: goSettings }
    ],
    email ? [{ name: '로그아웃', Icon: LogOut, run: signOut }] : []
  ]
  return (
    <>
      <span className="problem" role="status">
        {failing && '서버에 저장하지 못함'}
      </span>
      <div className="account">
        <i aria-hidden="true">{email ? name[0].toUpperCase() : <Monitor size={16} />}</i>
        <div>
          <b>{name}</b>
          <span>{email}</span>
        </div>
        <MenuButton label="계정 메뉴" className="ib" tip groups={menu}>
          <EllipsisVertical size={16} />
        </MenuButton>
      </div>
    </>
  )
}
