/** 왼쪽 메뉴의 맨 아래: 로그인한 계정과 서버에 저장하고 있는지 */
import { EllipsisVertical } from 'lucide-react'
import { signOut, useSession } from '../../cloud/session'
import { MenuButton } from '../../editor/view/Menu'

export function AccountRow() {
  const { email, failing } = useSession()
  if (!email) return null
  const [name] = email.split('@')
  return (
    <>
      <span className="problem" role="status">
        {failing && '서버에 저장하지 못함'}
      </span>
      <div className="account">
        <i aria-hidden="true">{name[0].toUpperCase()}</i>
        <div>
          <b>{name}</b>
          <span>{email}</span>
        </div>
        <MenuButton label="계정 메뉴" className="ib" tip groups={[[{ name: '로그아웃', run: signOut }]]}>
          <EllipsisVertical size={16} />
        </MenuButton>
      </div>
    </>
  )
}
