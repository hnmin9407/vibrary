/** 레이아웃 39종과 빈 슬라이드. 새 레이아웃은 종류에 맞는 파일에 만들고 그 파일의 목록에 더한다 */
import type { LayoutRef } from '../content'
import type { Mood } from '../theme/moods'
import { ANSWERS } from './answers'
import { CARE } from './care'
import { CAUSES } from './causes'
import { COVERS } from './covers'
import { DECISIONS } from './decisions'
import { DETAILS } from './details'
import { GRID } from './grid'
import { PROCEDURES } from './procedures'
import { SYMPTOMS } from './symptoms'
import { TREATMENTS } from './treatments'
import type { Layout, Plan } from './types'

const blank: Layout = { id: 'blank', name: '빈 슬라이드', group: '기타', fields: [], sample: {}, build() {} }
export const LAYOUTS: Layout[] = [
  ...COVERS,
  ...CAUSES,
  ...SYMPTOMS,
  ...PROCEDURES,
  ...TREATMENTS,
  ...DETAILS,
  ...DECISIONS,
  ...CARE,
  ...ANSWERS,
  blank
]
export const layoutOf = (id: string) => LAYOUTS.find(l => l.id === id)!
const PLANS: Record<Mood['arrangement'], Record<string, Plan>> = { cards: {}, grid: GRID }
/** 무드에 맞는 이름과 배치를 갖춘 레이아웃 */
export const arranged = (id: string, { arrangement }: Mood): Layout => ({
  ...layoutOf(id),
  ...PLANS[arrangement][id]
})
export const defaultRef = (id: string): LayoutRef => ({ id })
export const BLANK = defaultRef(blank.id)
