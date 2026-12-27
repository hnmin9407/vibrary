/** 레이어: 슬라이드의 요소를 앞에 보이는 것부터 묶음째 보인다 */
import { useState, type MouseEvent } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  Circle,
  Eye,
  EyeOff,
  Frame,
  Group as GroupIcon,
  Image,
  LayoutGrid,
  Lock,
  LockOpen,
  Minus,
  Smile,
  Square,
  Type,
  type LucideIcon
} from 'lucide-react'
import type { El, Group, Slide } from '../../model/types'
import { ancestors, elOf, isWithin, leaves, unitName, type Unit } from '../../model/groups'
import { ITEM_TITLE } from '../../model/layout'
import { get, select, slide, toggle, ui, useEditor, useSlide } from '../../store'
import { flag } from '../../actions'
import { ContextMenu, type MenuAt } from '../ContextMenu'
import { IconButton, PaneHead } from '../fields'
import { useLayerDrag } from './useLayerDrag'

const INDENT = 16
const EL_ICONS: Record<Exclude<El['type'], 'shape'>, LucideIcon> = {
  text: Type,
  image: Image,
  icon: Smile,
  line: Minus
}
const GROUP_ICONS: Record<Group['kind'], LucideIcon> = { list: LayoutGrid, item: Frame, bundle: GroupIcon }

function iconOf(s: Slide, u: Unit): LucideIcon {
  const el = elOf(s, u)
  if (!el) return GROUP_ICONS[s.groups[u].kind]
  if (el.type === 'shape') return el.kind === 'rect' ? Square : Circle
  return EL_ICONS[el.type]
}
/** 카드는 번호와 카드의 제목을 함께 보인다 */
function layerName(s: Slide, u: Unit) {
  if (s.groups[u]?.kind !== 'item') return unitName(s, u)
  const texts = leaves(s, u).filter(e => e.type === 'text')
  const title = texts.find(e => e.slot === ITEM_TITLE) ?? texts[0]
  return title ? `${unitName(s, u)} · ${unitName(s, title.id)}` : unitName(s, u)
}

/** 앞에 보이는 것이 위에 오는 목록. 묶음은 가장 앞 요소의 자리에 놓는다 */
function childrenOf(s: Slide, parent: Unit | null): Unit[] {
  const list = parent && s.groups[parent].list
  if (list) return list.items
  const units = s.els
    .toReversed()
    .filter(e => !parent || isWithin(s, e.id, parent))
    .map(e => {
      const chain = ancestors(s, e.id).map(g => g.id)
      const depth = parent ? chain.indexOf(parent) : chain.length
      return depth > 0 ? chain[depth - 1] : e.id
    })
  return [...new Set(units)]
}

interface FlagProps {
  /** 줄에 올리지 않아도 보인다 */
  keep: boolean
  label: string
  Icon: LucideIcon
  onClick: () => void
}
const FlagButton = ({ keep, label, Icon, onClick }: FlagProps) => (
  <button className={keep ? 'flag keep' : 'flag'} aria-label={label} data-tip={label} onClick={onClick}>
    <Icon size={13} />
  </button>
)

export function Layers() {
  const s = useSlide()
  const sel = useEditor(state => state.sel)
  const [opened, setOpened] = useState<Unit[]>([])
  const [menu, setMenu] = useState<MenuAt | null>(null)
  const { over, handlers } = useLayerDrag()
  /** 고른 요소가 든 묶음은 저절로 펼친다 */
  const revealed = sel.flatMap(u => ancestors(s, u).map(g => g.id))

  const openMenu = (e: MouseEvent, u: Unit) => {
    e.preventDefault()
    if (!get().sel.includes(u)) select([u], true)
    setMenu({ x: e.clientX, y: e.clientY, under: [] })
  }
  const layer = (u: Unit, depth: number) => {
    const els = leaves(s, u)
    const locked = els.some(e => e.locked)
    const hidden = els.every(e => e.hidden)
    const group = s.groups[u]
    const expanded = !!group && (opened.includes(u) || revealed.includes(u))
    const Twist = expanded ? ChevronDown : ChevronRight
    const Icon = iconOf(s, u)
    const state = [sel.includes(u) && 'on', hidden && 'dim', group && 'set', over?.unit === u && over.side]
    return (
      <li key={u} className={state.filter(Boolean).join(' ')}>
        <div
          className="layer"
          style={{ paddingLeft: depth * INDENT }}
          onMouseEnter={() => ui({ hover: u })}
          onMouseLeave={() => ui({ hover: null })}
          onContextMenu={e => openMenu(e, u)}
          {...handlers(u)}
        >
          {group ? (
            <button
              className="twist hit"
              aria-label={expanded ? '접기' : '펼치기'}
              onClick={() => setOpened(expanded ? opened.filter(o => o !== u) : [...opened, u])}
            >
              <Twist size={12} />
            </button>
          ) : (
            <i className="twist" />
          )}
          <Icon className="kind" size={14} />
          <button
            className="name"
            aria-pressed={sel.includes(u)}
            onClick={e => (e.shiftKey || e.ctrlKey ? toggle(u) : select([u], true))}
          >
            {layerName(s, u)}
          </button>
          <FlagButton
            keep={!locked}
            label={locked ? '잠금 풀기' : '잠그기'}
            Icon={locked ? Lock : LockOpen}
            onClick={() => flag([u], { locked: !locked })}
          />
          <FlagButton
            keep={hidden}
            label={hidden ? '보이기' : '숨기기'}
            Icon={hidden ? EyeOff : Eye}
            onClick={() => flag([u], { hidden: !hidden })}
          />
        </div>
        {expanded && <ul>{childrenOf(s, u).map(c => layer(c, depth + 1))}</ul>}
      </li>
    )
  }
  return (
    <section className="layers">
      <PaneHead title="레이어">
        <IconButton
          label="모두 접기"
          onClick={() => {
            setOpened([])
            select(get().sel.map(u => ancestors(slide(), u).at(-1)?.id ?? u))
          }}
        >
          <ChevronsDownUp size={15} />
        </IconButton>
      </PaneHead>
      <ul className="scroll">{childrenOf(s, null).map(u => layer(u, 0))}</ul>
      {menu && <ContextMenu at={menu} close={() => setMenu(null)} />}
    </section>
  )
}
