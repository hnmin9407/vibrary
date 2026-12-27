/** 예전에 저장한 작업을 지금 형식으로 바꾼다 */
import type { Work } from './records'
import { upgradeManuscript } from './upgradeManuscript'

/** 슬라이드에 종류를 적지 않던 때, 원고로 만든 이미지들. 구성한 차례와 레이아웃이 그대로인 것에만 적는다 */
function withKinds({ doc, brief, unstarted }: Work) {
  const shots = brief?.images?.shots
  if (unstarted || !shots || doc.slides.some(s => s.kind)) return doc
  const slides = doc.slides.map((slide, i) => {
    const { kind, layout } = shots[i] ?? {}
    return kind && kind !== 'slide' && layout === slide.layout.id ? { ...slide, kind } : slide
  })
  return { ...doc, slides }
}
export const upgradeWork = (work: Work): Work => ({
  ...work,
  doc: withKinds(work),
  ...(work.manuscript && { manuscript: upgradeManuscript(work.manuscript) })
})
