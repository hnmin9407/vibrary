/** 사진 칸에 AI로 그림을 만들고, 사진이 있으면 고치는 칸. 앞서 부탁한 말과 의견이 남아 있다 */
import { useState } from 'react'
import { RefreshCw, Sparkles } from 'lucide-react'
import { update } from '../../editor/actions'
import type { ImageEl } from '../../editor/model/types'
import { useSlide } from '../../editor/store'
import { Elapsed } from '../../editor/view/Elapsed'
import { ProgressBar } from '../../editor/view/ProgressBar'
import { TextBox } from '../../editor/view/TextBox'
import { useOpenWork } from '../../library/open'
import { titleOf } from '../../library/store'
import { redraw, stopRedraw, useRedraw } from '../redraw'

export function RedrawFields({ el }: { el: ImageEl }) {
  const slide = useSlide()
  const work = useOpenWork()
  const running = useRedraw(el.id)
  const [change, setChange] = useState('')
  const { prompt = '', note = '' } = el.ask ?? {}
  const title = titleOf(work)
  const fix = async () => {
    if (await redraw(el, slide, title, change)) setChange('')
  }
  return (
    <div className="redraw">
      {prompt && <p>{prompt}</p>}
      {el.src ? (
        <>
          {note && <p>{note}</p>}
          <TextBox named label="수정할 내용" value={change} set={setChange} />
        </>
      ) : (
        <TextBox
          named
          label="추가 의견"
          value={note}
          set={text => update([el], { ask: { prompt, note: text } }, 'ask')}
        />
      )}
      {running && (
        <>
          <ProgressBar label="그림 생성" />
          <button className="btn" onClick={() => stopRedraw(el.id)}>
            멈추기
            <Elapsed since={running.since} />
          </button>
        </>
      )}
      {!running && el.src && (
        <div className="pair">
          <button className="btn" onClick={() => redraw(el, slide, title)}>
            <RefreshCw size={15} />
            다시 생성
          </button>
          <button className="btn main" disabled={!change.trim()} onClick={fix}>
            <Sparkles size={15} />
            수정
          </button>
        </div>
      )}
      {!running && !el.src && (
        <button className="btn main" onClick={() => redraw(el, slide, title)}>
          <Sparkles size={15} />
          생성
        </button>
      )}
    </div>
  )
}
