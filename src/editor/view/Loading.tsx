/** AI의 답을 기다리는 화면. 언제 끝날지 알 수 없어 지난 시간만 보인다 */
import { Elapsed } from './Elapsed'
import { Papers } from './Papers'
import { ProgressBar } from './ProgressBar'

interface LoadingProps {
  label: string
  since: number
  stop: () => void
}
export const Loading = ({ label, since, stop }: LoadingProps) => (
  <main className="empty loading">
    <Papers />
    <h2>{label}</h2>
    <Elapsed since={since} />
    <div>
      <ProgressBar label={label} />
      <button className="btn" onClick={stop}>
        멈추기
      </button>
    </div>
  </main>
)
