/** 설정 메뉴: 거래처와 상관없이 앱 전체에 쓰는 것 */
import { useState } from 'react'
import { KeyRound, Sparkles } from 'lucide-react'
import { AccountBlock } from '../../cloud/view/AccountBlock'
import { toast } from '../../editor/store'
import { SelectField } from '../../editor/view/SelectField'
import { accountDraft, choicesFor, modelFor, useAccount, type Account, type Provider } from '../../writing/account'
import { PROVIDERS, TASKS } from '../../writing/config'
import { AiProblem, checkAccess } from '../../writing/ai'
import { BackupBlock } from './BackupBlock'
import { Row } from './client/Row'
import { SaveBar } from './SaveBar'

export function SettingsScreen() {
  const saved = useAccount()
  const draft = accountDraft.use()
  const account = saved && { ...saved, ...draft }
  return (
    <main className="settings scroll">
      <header>
        <h2>설정</h2>
      </header>
      {account && (
        <section>
          <h3>AI</h3>
          {PROVIDERS.map(({ id, name }) => (
            <ApiBlock key={id} by={id} name={name} account={account} />
          ))}
          <ModelRow account={account} />
        </section>
      )}
      <BackupBlock />
      <AccountBlock />
      <SaveBar unsaved={!!draft} disabled={!saved} save={accountDraft.save} />
    </main>
  )
}

function ApiBlock({ by, name, account }: { by: Provider; name: string; account: Account }) {
  const [checking, setChecking] = useState(false)
  const { key, on } = account.access[by]
  const check = async () => {
    setChecking(true)
    try {
      await checkAccess(by, account)
      accountDraft.confirm(by, key)
      toast('연결됨')
    } catch (e) {
      toast(e instanceof AiProblem ? e.message : '확인하지 못함')
    } finally {
      setChecking(false)
    }
  }
  return (
    <Row
      Icon={KeyRound}
      label={`${name} API`}
      note={on ? '연결됨' : '연결 안 됨'}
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
          aria-label={`${name} 인증키`}
          value={key}
          onChange={e => accountDraft.setKey(by, e.target.value.trim())}
        />
      </div>
    </Row>
  )
}
/** 연결을 확인한 곳의 모델만 고른다 */
function ModelRow({ account }: { account: Account }) {
  const tasks = TASKS.map(task => ({ ...task, groups: choicesFor(task.task, account) })).filter(t => t.groups.length)
  if (!tasks.length) return null
  return (
    <Row Icon={Sparkles} label="모델">
      {tasks.map(({ task, name, groups }) => (
        <SelectField
          key={task}
          label={name}
          value={modelFor(task, account)}
          groups={groups}
          set={model => accountDraft.edit({ models: { ...account.models, [task]: model } })}
          reset={null}
        />
      ))}
    </Row>
  )
}
