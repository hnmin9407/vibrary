/** 저장해 둔 원고들. 고르면 지금 원고와 다른 곳을 표시해 보인다 */
import { useVersions, whenOf } from '../../library/useVersions'
import type { Version } from '../../library/store'
import { PaneHead } from '../../editor/view/fields'

export type Past = Version<'manuscript'>

interface PastListProps {
  chosen: Past | null
  choose: (past: Past | null) => void
  /** 지금 원고를 버전으로 남기기 */
  keep: () => void
}
export function PastList({ chosen, choose, keep }: PastListProps) {
  const versions = useVersions('manuscript')
  return (
    <>
      <PaneHead title="버전">
        <button className="btn" onClick={keep}>
          저장
        </button>
      </PaneHead>
      <ul className="scroll outline" aria-label="버전">
        {versions.map(version => {
          const on = version.id === chosen?.id
          return (
            <li key={version.id}>
              <button aria-pressed={on} onClick={() => choose(on ? null : version)}>
                {whenOf(version)}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
