/** 보관함 위에 뜨는 편집 창. 닫으면 사라지는 움직임이 끝날 때까지 남아 있는다 */
import { useState } from 'react'
import { showMain } from '../../editor/actions'
import { Editor } from '../../editor/Editor'
import { startTheme } from '../../editor/model/theme'
import { ManuscriptEditor } from '../../manuscript/view/ManuscriptEditor'
import { OpenWork, useOpenWork } from '../open'
import type { WorkPlace } from '../place'
import {
  clientOf,
  openManuscript,
  openWork,
  saveWork,
  showWorkIn,
  titleOf,
  useLibrary,
  workOf,
  type Part,
  type Work
} from '../store'
import { useJob } from '../../imaging/job'
import { StartImages } from './StartImages'

const docSource = ({ id, clientId }: Work) => {
  const { theme, w, h } = clientOf(clientId)!
  return {
    read: () => openWork(id),
    write: (doc: Work['doc']) => saveWork(id, 'doc', doc),
    house: { theme: startTheme(theme), size: { w, h } }
  }
}
const manuscriptSource = ({ id }: Work) => ({
  read: () => openManuscript(id),
  write: (manuscript: Work['manuscript']) => saveWork(id, 'manuscript', manuscript!)
})

/** place가 없으면 닫힌 것 */
export function WorkWindow({ place }: { place?: WorkPlace }) {
  const [last, setLast] = useState(place)
  if (place && (place.id !== last?.id || place.part !== last.part || place.target !== last.target)) setLast(place)
  const pulls = useLibrary(s => s.pulls)
  const shown = place ?? last
  const work = shown && workOf(shown.id)
  if (!work) return null
  return (
    <div
      className="window-back"
      data-on={!!place}
      onTransitionEnd={e => {
        if (!place && e.target === e.currentTarget && e.propertyName === 'opacity') setLast(undefined)
      }}
    >
      <div className="window" role="dialog" aria-modal="true" aria-label={titleOf(work)}>
        <OpenWork value={work.id}>
          <WorkParts key={`${work.id} ${pulls[work.id] ?? 0}`} work={work} part={shown.part} target={shown.target} />
        </OpenWork>
      </div>
    </div>
  )
}

/** 한 번 연 탭은 되돌리기와 보던 자리를 잃지 않게 뒤에 남겨 둔다 */
function WorkParts({ work, part, target }: { work: Work; part: Part; target?: string }) {
  const { unstarted: waiting } = useOpenWork()
  const { again } = useJob(work.id)
  const [opened, setOpened] = useState<Part[]>([])
  if (!opened.includes(part) && !(waiting && part === 'doc')) setOpened([...opened, part])
  /** 뒤에 남겨 둔 이미지 화면도 같은 색으로 맞춘다 */
  const show = (main: string) => {
    if (opened.includes('doc')) showMain(main)
    void showWorkIn(work.id, main)
  }
  return (
    <>
      {opened.includes('manuscript') && (
        <ManuscriptEditor source={manuscriptSource(work)} active={part === 'manuscript'} show={show} />
      )}
      {(waiting || again) && part === 'doc' && <StartImages />}
      {!waiting && opened.includes('doc') && (
        <Editor source={docSource(work)} active={part === 'doc' && !again} target={target} />
      )}
    </>
  )
}
