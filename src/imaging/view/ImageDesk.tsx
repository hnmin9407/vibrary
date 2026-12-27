/** 이미지를 만들기 전에 구성을 확인하고 의견을 덧붙이고, 만든 그림을 살펴보는 화면 */
import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import type { Doc, Slide } from '../../editor/model/types'
import { Elapsed } from '../../editor/view/Elapsed'
import { IconButton, Toggle } from '../../editor/view/fields'
import { ProgressBar } from '../../editor/view/ProgressBar'
import { SlideView } from '../../editor/view/slide/SlideView'
import { TextBox } from '../../editor/view/TextBox'
import { useWidth } from '../../editor/view/useWidth'
import { toast } from '../../editor/store'
import { KIND_NAMES } from '../config'
import { drawShots, editPlan, editShot, finish, makePlan, planDoc, stop, useJob } from '../job'
import { isDrawn, withPicture } from '../shots'
import type { ImagePlan, Shot } from '../types'

/** 그림을 넣기 전의 슬라이드들. 의견을 적을 때는 다시 만들지 않는다 */
function useDoc(id: string, plan: ImagePlan) {
  const [made, setMade] = useState<{ of: string; doc: Doc } | null>(null)
  const latest = useRef(plan)
  useEffect(() => {
    latest.current = plan
  })
  useEffect(() => {
    let live = true
    planDoc(id, latest.current).then(
      doc => live && setMade({ of: plan.id, doc }),
      () => live && toast('불러오지 못함')
    )
    return () => {
      live = false
    }
  }, [id, plan.id])
  return made?.of === plan.id ? made.doc : null
}

export function ImageDesk({ id, plan }: { id: string; plan: ImagePlan }) {
  const { drawing, total, since, pictures } = useJob(id)
  const doc = useDoc(id, plan)
  const { shots, note = '' } = plan
  const busy = drawing.length > 0
  const wanted = shots.filter(s => s.on)
  const missing = wanted.filter(s => !pictures[s.id]).map(s => s.id)
  const started = Object.keys(pictures).length > 0
  const nameOf = ({ kind }: Shot, i: number) => (kind === 'slide' ? `${KIND_NAMES.slide} ${i + 1}` : KIND_NAMES[kind])
  return (
    <main className="desk">
      <div className="format past">
        <b>이미지 구성</b>
        {busy ? (
          <>
            <div className="drawing-state">
              <ProgressBar label="이미지 생성" done={total - drawing.length} total={total} />
              <span>
                {total}장 중 {total - drawing.length}장
              </span>
              <Elapsed since={since} />
            </div>
            <button className="btn" onClick={() => stop(id)}>
              멈추기
            </button>
          </>
        ) : (
          <>
            {!started && (
              <button className="btn" onClick={() => makePlan(id)}>
                다시 구성
              </button>
            )}
            <button className={missing.length ? 'btn' : 'btn main'} onClick={() => finish(id)}>
              편집하기
            </button>
            {missing.length > 0 && (
              <button className="btn main" disabled={!doc} onClick={() => drawShots(id, missing)}>
                {missing.length}장 생성
              </button>
            )}
          </>
        )}
      </div>
      <div className="scroll">
        <div className="shots">
          <TextBox named label="전체 추가 의견" value={note} set={text => editPlan(id, { note: text })} />
          {doc &&
            shots.map((shot, i) => (
              <ShotRow
                key={shot.id}
                name={nameOf(shot, i)}
                shot={shot}
                doc={doc}
                slide={withPicture(doc.slides[i], pictures[shot.id])}
                drawing={drawing.includes(shot.id)}
                edit={patch => editShot(id, shot.id, patch)}
                redraw={pictures[shot.id] && !busy ? () => drawShots(id, [shot.id]) : undefined}
              />
            ))}
        </div>
      </div>
    </main>
  )
}

interface ShotRowProps {
  name: string
  shot: Shot
  doc: Doc
  slide: Slide
  drawing: boolean
  edit: (patch: Partial<Shot>) => void
  /** 만든 그림이 있을 때만 */
  redraw?: () => void
}
function ShotRow({ name, shot, doc: { theme, w, h }, slide, drawing, edit, redraw }: ShotRowProps) {
  const box = useRef<HTMLDivElement>(null)
  const width = useWidth(box)
  const drawn = isDrawn(slide) && !shot.photo
  return (
    <section className="shot" aria-label={name}>
      <div ref={box} aria-busy={drawing} style={{ aspectRatio: w / h }}>
        <SlideView slide={slide} theme={theme} w={w} h={h} scale={width / w} />
        {drawing && <span>만드는 중</span>}
      </div>
      <div>
        <header>
          <h3>{name}</h3>
          {redraw && (
            <IconButton label="다시 생성" onClick={redraw}>
              <RefreshCw size={16} />
            </IconButton>
          )}
          {drawn && <Toggle label="그림 생성" named={false} value={shot.on} set={on => edit({ on })} reset={null} />}
        </header>
        {drawn && <p>{shot.prompt}</p>}
        {drawn && shot.on && <TextBox named label="추가 의견" value={shot.note ?? ''} set={note => edit({ note })} />}
      </div>
    </section>
  )
}
