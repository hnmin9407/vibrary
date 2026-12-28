/** 패널의 카테고리. 안에 든 칸들이 알려 준 되돌리기를 모아 제목 줄의 단추 하나로 되돌린다 */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, RotateCcw } from 'lucide-react'
import type { Reset } from '../actions'
import { asOne } from '../store'
import { IconButton, keepFocus } from './fields'
import { PanelContext, useFold, useFoldAll } from './folds'
import { SectionResets, type Resets } from './resets'

interface SectionProps {
  title: string
  /** 제목이 바뀌어도 여닫은 것을 기억할 이름 */
  name?: string
  /** 처음부터 펼쳐 둔다 */
  open?: boolean
  children: ReactNode
}
export function Section({ title, name = title, open: first = false, children }: SectionProps) {
  const { open, toggle, inside } = useFold(name, first)
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set())
  const [runs] = useState(() => new Map<string, Reset>())
  /** 숫자를 쓰다가 되돌리면 칸을 새로 만들어 쓰던 것을 버린다 */
  const [turn, setTurn] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const resets = useMemo<Resets>(
    () => ({
      runs,
      mark: (id, on) => setChanged(now => new Set(on ? [...now, id] : [...now].filter(other => other !== id)))
    }),
    [runs]
  )
  const reset = async () => {
    await asOne([...runs.values()].filter(run => run !== null))
    if (box.current!.contains(document.activeElement)) setTurn(turn + 1)
  }
  return (
    <section className="sec">
      <h3>
        <button aria-expanded={open} onMouseDown={keepFocus} onClick={toggle}>
          {title}
          <ChevronDown size={15} />
        </button>
        {changed.size > 0 && (
          <IconButton label={`${title} 기본값으로`} onClick={reset}>
            <RotateCcw size={13} />
          </IconButton>
        )}
      </h3>
      <SectionResets value={resets}>
        <div className="fold" data-open={open} inert={!open}>
          <div key={turn} ref={box}>
            <PanelContext value={inside}>
              <div className="fields">{children}</div>
            </PanelContext>
          </div>
        </div>
      </SectionResets>
    </section>
  )
}

/** 카테고리 안에서 처음에는 접혀 있고 필요할 때 여는 칸들. 되돌리기는 카테고리가 맡는다 */
export function SubSection({ title, children }: Pick<SectionProps, 'title' | 'children'>) {
  const { open, toggle } = useFold(title, false)
  return (
    <div className="sub">
      <button type="button" className="field" aria-expanded={open} onMouseDown={keepFocus} onClick={toggle}>
        <span>{title}</span>
        <ChevronDown size={14} />
      </button>
      <div className="fold" data-open={open} inert={!open}>
        <div>
          <div className="fields">{children}</div>
        </div>
      </div>
    </div>
  )
}

/** 패널의 카테고리를 한꺼번에 접고 펼치는 단추 */
export function FoldAll() {
  const { open, toggle } = useFoldAll()
  const Icon = open ? ChevronsDownUp : ChevronsUpDown
  return (
    <IconButton label={open ? '모두 접기' : '모두 펼치기'} onClick={toggle}>
      <Icon size={15} />
    </IconButton>
  )
}
