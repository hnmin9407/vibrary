/** 저장해 둔 슬라이드들의 모습. 누르면 그때로 돌아간다 */
import { useKeepSlides } from '../../../library/keep'
import { restore } from '../../../library/restore'
import { useVersions, whenOf } from '../../../library/useVersions'
import { Cover } from '../../../library/view/Cover'
import { PaneHead } from '../fields'
import { Tile } from './Tile'

export function VersionsPanel() {
  const versions = useVersions('doc')
  const keep = useKeepSlides()
  return (
    <>
      <PaneHead title="버전">
        <button className="btn" onClick={keep}>
          저장
        </button>
      </PaneHead>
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
