import type { Content, Field, Item, ItemField } from '../content'
import type { LogoPlace } from '../theme'
import type { Builder } from './builder'

/** 내용이 아니라 배치로 나눈 묶음. 고르는 화면에 이 순서로 보인다 */
export const LAYOUT_GROUPS = [
  '표지',
  '사진 한 장',
  '사진 여러 장',
  '카드와 아이콘',
  '목록과 표',
  '이어진 그림',
  '기타'
] as const
type Edge = 'n' | 'e' | 's' | 'w'
/** 글 영역과 맞닿아, 끌면 글 영역도 함께 바뀌는 사진의 가장자리. square: 어느 쪽을 끌어도 가로세로가 함께 바뀐다 */
export type PhotoEdges = 'square' | Edge[]
export interface Layout {
  id: string
  /** 내용이 아니라 배치의 특징. 겹치지 않게 짓는다 */
  name: string
  group: (typeof LAYOUT_GROUPS)[number]
  photoEdges?: PhotoEdges
  /** 표지와 마무리만 위에 둔다. 적지 않으면 bottom(아래 가운데) */
  logo?: LogoPlace
  /** 화면에 놓는 내용 */
  fields: Field[]
  /** grid: 한 줄 개수와 간격을 바꿀 수 있다. cells: 표처럼 좁은 칸이 이어진다 */
  items?: { fields: ItemField[]; max: number; grid?: boolean; cells?: boolean }
  /** 새 슬라이드에 넣는 안내 글(prompts). 항목의 개수도 여기서 정해진다 */
  sample: Content
  build: (b: Builder, c: Content & { items: Item[] }) => void
}
/** 같은 내용을 다른 무드에서 배치하는 방법 */
export type Plan = Pick<Layout, 'name' | 'photoEdges' | 'logo' | 'build'>
