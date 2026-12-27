/** 고르는 화면에 보이는 레이아웃의 묶음 */
import { LAYOUT_GROUPS, LAYOUTS } from '../model/layout'

const GROUPS = LAYOUT_GROUPS.map(name => ({ name, layouts: LAYOUTS.filter(l => l.group === name) }))
/** 거래처가 즐겨 쓰는 레이아웃을 맨 위에 한 번 더 보인다 */
export function groupsFor(favorites: string[]) {
  const starred = LAYOUTS.filter(l => favorites.includes(l.id))
  return starred.length ? [{ name: '즐겨찾기', layouts: starred }, ...GROUPS] : GROUPS
}
