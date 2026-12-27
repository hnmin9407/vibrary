/** 원고의 지난 모습들. 고르면 지금 원고와 다른 곳을 표시해 보인다 */
import { useVersions, whenOf } from '../../library/useVersions'
import type { Version } from '../../library/store'
import { PaneHead } from '../../editor/view/fields'

export type Past = Version<'manuscript'>

export function PastList({ chosen, choose }: { chosen: Past | null; choose: (past: Past | null) => void }) {
  const versions = useVersions('manuscript')
  return (
    <>
      <PaneHead title="버전" />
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
