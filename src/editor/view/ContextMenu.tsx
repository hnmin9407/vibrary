import { get, select, slide, startEdit } from '../store'
import { elOf, unitName, type Unit } from '../model/groups'
import {
  bundle,
  canPaste,
  copySelection,
  duplicate,
  flag,
  order,
  pasteSelection,
  remove,
  unbundle,
  unitLocked
} from '../actions'
import { Menu, type MenuItem } from './Menu'
import { usePopup } from './usePopup'

export interface MenuAt {
  x: number
  y: number
  under: Unit[]
}
/** 같은 자리에 겹친 요소를 보이는 최대 개수 */
const UNDER_LIMIT = 7

/** 줄로 나뉘는 메뉴 묶음들 */
function menuItems(under: Unit[]): MenuItem[][] {
  const s = slide()
  const { sel } = get()
  const single = sel.length === 1 ? sel[0] : null
  const group = single ? s.groups[single] : undefined
  const fixed = !!group?.slot || !!s.groups[group?.gid ?? '']?.slot
  const locked = sel.length > 0 && sel.every(u => unitLocked(s, u))
  const paste: MenuItem = { name: '붙여넣기', run: pasteSelection, off: !canPaste() }
  if (!sel.length) return [[paste]]
  const isText = single && elOf(s, single)?.type === 'text'
  return [
    under.length > 1
      ? under
          .slice(0, UNDER_LIMIT)
          .map(u => ({ name: unitName(s, u), on: sel.includes(u), run: () => select([u], true) }))
      : [],
    [
      ...(isText ? [{ name: '글 수정', run: () => startEdit(single) }] : []),
      { name: '복사', run: copySelection },
      { name: '복제', run: duplicate, off: locked },
      paste
    ],
    [
      { name: '맨 앞으로', run: () => order('front'), off: locked },
      { name: '앞으로', run: () => order('up'), off: locked },
      { name: '뒤로', run: () => order('down'), off: locked },
      { name: '맨 뒤로', run: () => order('back'), off: locked }
    ],
    [
      ...(sel.length > 1 ? [{ name: '묶기', run: bundle }] : []),
      ...(group && !fixed ? [{ name: group.kind === 'bundle' ? '묶음 풀기' : '목록 풀기', run: unbundle }] : []),
      { name: locked ? '잠금 풀기' : '잠그기', run: () => flag(sel, { locked: !locked }) },
      { name: '지우기', run: remove, off: locked }
    ]
  ]
}

export function ContextMenu({ at: { x, y, under }, close }: { at: MenuAt; close: () => void }) {
  const box = usePopup<HTMLDivElement>(true, close)
  return <Menu groups={menuItems(under)} x={x} y={y} box={box} close={close} />
}
