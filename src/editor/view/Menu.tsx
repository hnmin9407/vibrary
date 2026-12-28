/** 떠 있는 메뉴 */
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useAgain } from './useAgain'
import { useLeaving } from './useLeaving'
import { usePopup } from './usePopup'

interface Label {
  name: string
  /** 이름 앞에 보이는 아이콘 */
  Icon?: LucideIcon
}
interface Action extends Label {
  run: () => void
  more?: undefined
  off?: boolean
  on?: boolean
  /** 되돌릴 수 없어 한 번 더 눌러야 함 */
  again?: boolean
}
/** 누르거나 가리키면 옆에 메뉴가 하나 더 열리는 줄 */
interface More extends Label {
  more: MenuItem[][]
}
export type MenuItem = Action | More
interface MenuProps {
  /** 줄로 나뉘는 묶음들 */
  groups: MenuItem[][]
  x: number
  y: number
  /** 아래에 자리가 없을 때 메뉴의 아래쪽이 놓일 곳 */
  above?: number
  box: RefObject<HTMLDivElement | null>
  close: () => void
}
/** 화면 가장자리와 메뉴 사이의 간격 */
const EDGE = 8
/** 단추와 그 아래 메뉴 사이의 간격 */
const GAP = 4
/** 옆 메뉴로 비스듬히 건너가는 동안 닫지 않고 기다리는 시간 */
const CROSS_MS = 220

const Groups = ({ groups, close }: Pick<MenuProps, 'groups' | 'close'>) =>
  groups
    .filter(items => items.length)
    .map((items, i) => (
      <div key={i}>
        {items.map((item, j) =>
          item.more ? <MoreRow key={j} item={item} close={close} /> : <MenuRow key={j} item={item} close={close} />
        )}
      </div>
    ))

export function Menu({ groups, x, y, above, box, close }: MenuProps) {
  const [place, setPlace] = useState({ left: x, top: y })
  useLeaving(box)
  useLayoutEffect(() => {
    // 나타나는 동안 줄어 보이는 것과 상관없는 크기
    const { offsetWidth: width, offsetHeight: height } = box.current!
    box.current!.querySelector('button')?.focus()
    const lowest = innerHeight - height - EDGE
    const over = above === undefined ? -1 : above - height
    const top = y > lowest && over >= EDGE ? over : Math.min(y, lowest)
    setPlace({ left: Math.min(x, innerWidth - width - EDGE), top })
  }, [x, y, above, box])
  return (
    <div
      className="menu"
      role="menu"
      ref={box}
      style={place}
      onPointerDown={e => e.stopPropagation()}
      onContextMenu={e => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <Groups groups={groups} close={close} />
    </div>
  )
}
function MenuRow({ item, close }: { item: Action; close: () => void }) {
  const run = () => {
    close()
    item.run()
  }
  const { tip, handlers } = useAgain(run)
  return (
    <>
      <button role="menuitem" disabled={item.off} data-on={item.on} {...(item.again ? handlers : { onClick: run })}>
        {item.Icon && <item.Icon size={14} />}
        {item.name}
      </button>
      {tip}
    </>
  )
}

function MoreRow({ item: { name, Icon, more }, close }: { item: More; close: () => void }) {
  const [open, setOpen] = useState(false)
  const leaving = useRef(0)
  return (
    <div
      className="more"
      onPointerEnter={() => {
        clearTimeout(leaving.current)
        setOpen(true)
      }}
      onPointerLeave={() => {
        leaving.current = window.setTimeout(() => setOpen(false), CROSS_MS)
      }}
    >
      <button role="menuitem" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(true)}>
        {Icon && <Icon size={14} />}
        {name}
        <ChevronRight className="next" size={14} />
      </button>
      {open && <SideMenu name={name} groups={more} close={close} />}
    </div>
  )
}
/** 줄의 오른쪽에 열리고, 자리가 없으면 왼쪽에 열린다 */
function SideMenu({ name, groups, close }: { name: string; groups: MenuItem[][]; close: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ side: 'right', up: 0 })
  useLeaving(box)
  useLayoutEffect(() => {
    const row = box.current!.parentElement!.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = box.current!
    setPlace({
      side: row.right + width + EDGE > innerWidth ? 'left' : 'right',
      up: Math.max(0, row.top + height + EDGE - innerHeight)
    })
  }, [])
  return (
    <div
      className="menu side"
      role="menu"
      aria-label={name}
      ref={box}
      data-side={place.side}
      style={{ marginTop: -place.up }}
    >
      <Groups groups={groups} close={close} />
    </div>
  )
}

interface MenuButtonProps {
  label: string
  className: string
  /** 아이콘만 있으면 이름을 툴팁으로 보인다 */
  tip?: boolean
  disabled?: boolean
  groups: MenuItem[][]
  children: ReactNode
}
/** 누르면 바로 아래에 메뉴가 열리는 단추 */
export function MenuButton({ label, className, tip, disabled, groups, children }: MenuButtonProps) {
  const [at, setAt] = useState<{ x: number; y: number; above: number } | null>(null)
  const close = () => setAt(null)
  const box = usePopup<HTMLSpanElement>(!!at, close)
  const menu = useRef<HTMLDivElement>(null)
  return (
    <span className="menu-button" ref={box}>
      <button
        type="button"
        className={className}
        aria-label={label}
        data-tip={tip ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={!!at}
        disabled={disabled}
        onClick={e => {
          const { left, top, bottom } = e.currentTarget.getBoundingClientRect()
          setAt(at ? null : { x: left, y: bottom + GAP, above: top - GAP })
        }}
      >
        {children}
      </button>
      {at && <Menu {...at} groups={groups} box={menu} close={close} />}
    </span>
  )
}
