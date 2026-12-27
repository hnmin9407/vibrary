/** 설정의 계정: 로그인한 Google 계정과 로그아웃 */
import { useState } from 'react'
import { CircleUserRound } from 'lucide-react'
import { toast } from '../../editor/store'
import { Row } from '../../library/view/client/Row'
import { signOut, useSession } from '../session'

export function AccountBlock() {
  const { at, email } = useSession()
  const [busy, setBusy] = useState(false)
  if (at !== 'in') return null
  const leave = async () => {
    setBusy(true)
    if (!(await signOut().catch(() => false))) toast('서버에 저장하지 못해 로그아웃하지 않음')
    setBusy(false)
  }
  return (
    <section>
      <h3>계정</h3>
      <Row
        Icon={CircleUserRound}
        label="Google"
        note={email}
        aside={
          <div className="row-actions">
            <button type="button" className="btn" disabled={busy} onClick={leave}>
              로그아웃
            </button>
          </div>
        }
      />
    </section>
  )
}
