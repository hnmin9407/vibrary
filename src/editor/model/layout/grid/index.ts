/** 얇은 선으로 칸을 나누는 배치. 레이아웃의 id로 찾는다 */
import type { Plan } from '../types'
import { BOARDS } from './boards'
import { COVERS } from './covers'
import { FLOWS } from './flows'
import { GALLERIES } from './galleries'
import { rowRule } from './parts'
import { PHOTOS } from './photos'

/** 아래에 로고 줄이 있으면 그 위에 선을 긋는다 */
const grounded = (plan: Plan): Plan => ({
  ...plan,
  build(b, c) {
    plan.build(b, c)
    if (b.floor < b.h) rowRule(b, 'floorRule', b.floor)
  }
})
const PLANS: Record<string, Plan> = { ...COVERS, ...PHOTOS, ...GALLERIES, ...BOARDS, ...FLOWS }
export const GRID = Object.fromEntries(Object.entries(PLANS).map(([id, plan]) => [id, grounded(plan)]))
