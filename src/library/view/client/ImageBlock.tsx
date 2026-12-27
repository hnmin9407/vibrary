/** 새 이미지가 시작하는 디자인. 예시 슬라이드를 보며 고른다 */
import { useRef } from 'react'
import { LayoutTemplate, Palette, Type } from 'lucide-react'
import { useEditor } from '../../../editor/store'
import { Mains } from '../../../editor/view/design/ColorPanel'
import { FontFields } from '../../../editor/view/design/FontPanel'
import { MoodTiles } from '../../../editor/view/design/MoodPanel'
import { SlideView } from '../../../editor/view/slide/SlideView'
import { useWidth } from '../../../editor/view/useWidth'
import { Row } from './Row'

export const ImageBlock = () => (
  <section>
    <h3>이미지</h3>
    <Samples />
    <Row Icon={LayoutTemplate} label="무드" note="이미지 전체의 분위기입니다. 위의 미리보기에서 확인할 수 있습니다.">
      <MoodTiles />
    </Row>
    <Row
      Icon={Palette}
      label="색"
      note="이미지의 포인트 색입니다. 여러 개를 두면 같은 이미지를 색마다 저장할 수 있습니다."
    >
      <div className="color-tiles">
        <Mains />
      </div>
    </Row>
    <Row Icon={Type} label="글꼴" note="이미지의 제목과 본문에 쓰는 글꼴입니다.">
      <div className="font-cards">
        <FontFields />
      </div>
    </Row>
  </section>
)

/** 보이는 예시의 수. 자리를 똑같이 나눈다 */
const SAMPLES = 4
function Samples() {
  const { slides, theme, w, h } = useEditor(s => s.doc)
  const first = useRef<HTMLDivElement>(null)
  const width = useWidth(first)
  return (
    <div className="samples" role="group" aria-label="미리보기">
      <h4>미리보기</h4>
      {slides.slice(0, SAMPLES).map((slide, i) => (
        <div key={slide.id} ref={i ? undefined : first} style={{ aspectRatio: w / h }}>
          <SlideView slide={slide} theme={theme} w={w} h={h} scale={width / w} />
        </div>
      ))}
    </div>
  )
}
