/** 설정 메뉴: 거래처와 상관없이 앱 전체에 쓰는 것 */
import { useState } from 'react'
import { KeyRound, Sparkles } from 'lucide-react'
import { AccountBlock } from '../../cloud/view/AccountBlock'
import { toast } from '../../editor/store'
import { SelectField } from '../../editor/view/SelectField'
import { accountDraft, useAccount, type Account } from '../../writing/account'
import { TASKS } from '../../writing/config'
import { checkAccount, GeminiProblem } from '../../writing/gemini'
import { BackupBlock } from './BackupBlock'
import { Row } from './client/Row'
import { SaveBar } from './SaveBar'

export function SettingsScreen() {
  const saved = useAccount()
  const draft = accountDraft.use()
  return (
    <main className="settings scroll">
      <header>
        <h2>설정</h2>
      </header>
      {saved && <GeminiBlock account={{ ...saved, ...draft }} />}
      <BackupBlock />
      <AccountBlock />
      <SaveBar unsaved={!!draft} disabled={!saved} save={accountDraft.save} />
    </main>
  )
}

function GeminiBlock({ account }: { account: Account }) {
  const [checking, setChecking] = useState(false)
  const check = async () => {
    setChecking(true)
    try {
      await checkAccount(account)
      toast('연결됨')
    } catch (e) {
      toast(e instanceof GeminiProblem ? e.message : '확인하지 못함')
    } finally {
      setChecking(false)
    }
  }
  return (
    <section>
      <h3>Gemini API</h3>
      <Row
        Icon={KeyRound}
        label="인증키"
        aside={
          <div className="row-actions">
            <button type="button" className="btn" disabled={checking} onClick={check}>
              {checking ? '확인 중' : '연결 확인'}
            </button>
          </div>
        }
      >
        <div className="field boxed">
          <input
            type="password"
            autoComplete="off"
            aria-label="인증키"
            value={account.key}
            onChange={e => accountDraft.edit({ key: e.target.value.trim() })}
          />
        </div>
      </Row>
      <Row Icon={Sparkles} label="모델">
        {TASKS.map(({ task, name, models }) => (
          <SelectField
            key={task}
            label={name}
            value={account.models[task]}
            groups={[{ options: models }]}
            set={model => accountDraft.edit({ models: { ...account.models, [task]: model } })}
            reset={null}
          />
        ))}
      </Row>
    </section>
  )
}
