/** 사진 칸에 AI로 그림을 만들고, 사진이 있으면 고치는 칸. 앞서 부탁한 말과 의견이 남아 있다 */
import { Sparkles } from 'lucide-react'
import { update } from '../../editor/actions'
import type { ImageEl } from '../../editor/model/types'
import { useSlide } from '../../editor/store'
import { TextBox } from '../../editor/view/TextBox'
import { useOpenWork } from '../../library/open'
import { titleOf } from '../../library/store'
import { AskAgain, Waiting } from '../../writing/view/AskAgain'
import { redraw } from '../redraw'
import { stopRunning, useRunning } from '../running'

export function RedrawFields({ el }: { el: ImageEl }) {
  const slide = useSlide()
  const work = useOpenWork()
  const running = useRunning(el.id)
  const { prompt = '', note = '' } = el.ask ?? {}
  const title = titleOf(work)
  return (
    <div className="redraw">
      {prompt && <p>{prompt}</p>}
      {el.src ? (
        note && <p>{note}</p>
      ) : (
        <TextBox
          named
          label="추가 의견"
          value={note}
          set={text => update([el], { ask: { prompt, note: text } }, 'ask')}
        />
      )}
      {el.src && (
        <AskAgain
          label="그림 생성"
          since={running?.since}
          stop={() => stopRunning(el.id)}
          again={() => redraw(el, slide, title)}
          fix={change => redraw(el, slide, title, change)}
        />
      )}
      {!el.src && running && <Waiting label="그림 생성" since={running.since} stop={() => stopRunning(el.id)} />}
      {!running && !el.src && (
        <button className="btn main" onClick={() => redraw(el, slide, title)}>
          <Sparkles size={15} />
          생성
        </button>
      )}
    </div>
  )
}
