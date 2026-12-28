/** AI가 만든 것을 다시 만들거나, 적은 말대로 고치는 칸 */
import { useState } from 'react'
import { RefreshCw, Sparkles } from 'lucide-react'
import { Elapsed } from '../../editor/view/Elapsed'
import { ProgressBar } from '../../editor/view/ProgressBar'
import { TextBox } from '../../editor/view/TextBox'

interface WaitingProps {
  /** 기다리는 일의 이름 */
  label: string
  since: number
  stop: () => void
}
export const Waiting = ({ label, since, stop }: WaitingProps) => (
  <>
    <ProgressBar label={label} />
    <button className="btn" onClick={stop}>
      멈추기
      <Elapsed since={since} />
    </button>
  </>
)

interface AskAgainProps extends Omit<WaitingProps, 'since'> {
  /** 부탁한 때. 기다리는 것이 없으면 undefined */
  since?: number
  /** 다시 만들 수 없으면 없다 */
  again?: () => unknown
  /** 다 고치면 true */
  fix: (change: string) => Promise<boolean>
}
export function AskAgain({ label, since, stop, again, fix }: AskAgainProps) {
  const [change, setChange] = useState('')
  const send = async () => {
    if (await fix(change)) setChange('')
  }
  return (
    <div className="redraw">
      <TextBox named label="수정할 내용" value={change} set={setChange} />
      {since ? (
        <Waiting label={label} since={since} stop={stop} />
      ) : (
        <div className="pair">
          <button className="btn" disabled={!again} onClick={again}>
            <RefreshCw size={15} />
            다시 생성
          </button>
          <button className="btn main" disabled={!change.trim()} onClick={send}>
            <Sparkles size={15} />
            수정
          </button>
        </div>
      )}
    </div>
  )
}
