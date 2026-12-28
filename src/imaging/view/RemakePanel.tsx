/** 지금 슬라이드나 모든 슬라이드를 원고로 다시 만드는 칸 */
import { RefreshCw } from 'lucide-react'
import type { ImageEl, Slide } from '../../editor/model/types'
import { Section } from '../../editor/view/Section'
import { useOpenWork } from '../../library/open'
import { isBlank } from '../../manuscript/title'
import { AskAgain } from '../../writing/view/AskAgain'
import { startAgain } from '../job'
import { remake } from '../remake'
import { stopRunning, useRunning } from '../running'
import { RedrawFields } from './RedrawFields'

export function RemakePanel({ slide }: { slide: Slide }) {
  const { id, manuscript } = useOpenWork()
  const running = useRunning(slide.id)
  // 삽화와 병원 이미지는 그림 하나가 슬라이드 전체다
  const picture = slide.kind && slide.els.find((e): e is ImageEl => e.type === 'image' && !e.logo)
  const written = !isBlank(manuscript)
  if (slide.kind ? !picture : !written) return null
  return (
    <Section title="AI">
      {picture ? (
        <RedrawFields key={picture.id} el={picture} />
      ) : (
        <AskAgain
          key={slide.id}
          label="슬라이드 생성"
          since={running?.since}
          stop={() => stopRunning(slide.id)}
          again={() => remake(id, slide)}
          fix={change => remake(id, slide, change)}
        />
      )}
      {written && (
        <button className="btn" onClick={() => startAgain(id)}>
          <RefreshCw size={15} />
          모든 이미지 다시 만들기
        </button>
      )}
    </Section>
  )
}
