/** 지금 슬라이드들의 지난 모습. 누르면 그때로 돌아가고, 돌아가기 전의 모습도 버전으로 남는다 */
import { restore } from '../../../library/restore'
import { useVersions, whenOf } from '../../../library/useVersions'
import { Cover } from '../../../library/view/Cover'
import { PaneHead } from '../fields'
import { Tile } from './Tile'

export function VersionsPanel() {
  const versions = useVersions('doc')
  return (
    <>
      <PaneHead title="버전" />
      <div className="scroll">
        <div className="block tiles two">
          {versions.map(version => (
            <Tile key={version.id} name={whenOf(version)} onClick={() => restore(version)}>
              <Cover doc={version.doc} />
            </Tile>
          ))}
        </div>
      </div>
    </>
  )
}
