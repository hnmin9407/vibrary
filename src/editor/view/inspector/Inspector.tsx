import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react'
import { RemakePanel } from '../../../imaging/view/RemakePanel'
import { RANGE } from '../../config'
import type { El, Slide } from '../../model/types'
import { ancestors, elOf, leavesOf, unitName, type Unit } from '../../model/groups'
import { LIST_SLOT, LOGO_SLOT } from '../../model/layout'
import { select, useEditor, useMeasureTick, useSlide, useSlideName } from '../../store'
import { flag, resetEls, sharedValue, selectParent, unitLocked } from '../../actions'
import { ContextMenu, type MenuAt } from '../ContextMenu'
import { IconButton, PaneHead, Toggle } from '../fields'
import { FoldAll, Section } from '../Section'
import { Slider } from '../inputs'
import { PanelContext } from '../folds'
import { LogoFields } from '../LogoFields'
import { BackdropPanel } from '../design/BackdropPanel'
import { ColorPanel } from '../design/ColorPanel'
import { FontPanel } from '../design/FontPanel'
import { MoodPanel } from '../design/MoodPanel'
import { IconPanel } from './IconPanel'
import { ImagePanel } from './ImagePanel'
import { LayoutPanel } from './LayoutPanel'
import { LinePanel } from './LinePanel'
import { ListPanel } from './ListPanel'
import { LogoPanel } from './LogoPanel'
import { OverlayPanel } from '../design/OverlayPanel'
import { PlaceFields } from './PlaceFields'
import { ShapePanel } from './ShapePanel'
import { TextPanel } from './TextPanel'

/** 고른 것의 속성. 고른 것이 없으면 슬라이드의 속성 */
export function Inspector() {
  useMeasureTick()
  const s = useSlide()
  const sel = useEditor(state => state.sel)
  const els = leavesOf(s, sel)
  const locked = sel.some(u => unitLocked(s, u))
  /** 로고의 투명도는 로고 속성에서 바꾼다 */
  const isLogo = els.length === 1 && els[0].slot === LOGO_SLOT
  const opacity = els.length ? sharedValue(els, 'opacity') : 1
  return (
    <PanelContext value="props">
      <aside className="props">
        {els.length ? <SelectionHead slide={s} sel={sel} /> : <SlideHead />}
        <div className="scroll">
          {!els.length ? (
            <SlidePanel slide={s} />
          ) : (
            <>
              <ListSection slide={s} sel={sel} />
              <KindPanel els={els} />
              <Section title="위치와 크기">
                <Toggle label="잠금" value={locked} set={locked => flag(sel, { locked })} reset={null} />
                {!locked && <PlaceFields sel={sel} />}
              </Section>
              {!isLogo && (
                <Section title="투명도">
                  <Slider
                    label="진하기"
                    {...RANGE.opacity}
                    value={opacity === 'mixed' ? null : Math.round(opacity * 100)}
                    reset={resetEls(els, 'opacity')}
                    set={v => flag(sel, { opacity: v / 100 }, 'opacity')}
                  />
                </Section>
              )}
            </>
          )}
        </div>
      </aside>
    </PanelContext>
  )
}

const SlideHead = () => (
  <PaneHead title={useSlideName()}>
    <FoldAll />
  </PaneHead>
)
const SlidePanel = ({ slide: s }: { slide: Slide }) => (
  <>
    <RemakePanel slide={s} />
    <LayoutPanel slide={s} />
    <BackdropPanel />
    <OverlayPanel />
    <MoodPanel />
    <ColorPanel />
    <FontPanel />
    {s.els.some(e => e.slot === LOGO_SLOT) && (
      <Section title="로고">
        <LogoFields />
      </Section>
    )}
  </>
)

/** 고른 것의 이름과, 묶음 안의 요소일 때 바깥쪽을 고를 수 있는 경로 */
function SelectionHead({ slide: s, sel }: { slide: Slide; sel: Unit[] }) {
  const [menu, setMenu] = useState<MenuAt | null>(null)
  const [unit] = sel
  const single = sel.length === 1
  const title = !single ? `${sel.length}개 선택` : elOf(s, unit)?.type === 'text' ? '글자' : unitName(s, unit)
  const parents = single ? ancestors(s, unit).toReversed() : []
  return (
    <>
      <PaneHead title={title}>
        {parents.length > 0 && (
          <nav className="path" aria-label="바깥 묶음">
            <IconButton label="바깥쪽 고르기" onClick={selectParent}>
              <ChevronLeft size={16} />
            </IconButton>
            {parents.map((g, i) => (
              <span key={g.id}>
                {i > 0 && <ChevronRight size={12} />}
                <button onClick={() => select([g.id], true)}>{unitName(s, g.id)}</button>
              </span>
            ))}
          </nav>
        )}
        <IconButton label="더 보기" onClick={e => setMenu({ x: e.clientX, y: e.clientY, under: [] })}>
          <Ellipsis size={16} />
        </IconButton>
      </PaneHead>
      {menu && <ContextMenu at={menu} close={() => setMenu(null)} />}
    </>
  )
}

function ListSection({ slide: s, sel }: { slide: Slide; sel: Unit[] }) {
  if (sel.length !== 1) return null
  const chain = [...(s.groups[sel[0]] ? [s.groups[sel[0]]] : []), ...ancestors(s, sel[0])]
  const list = chain.find(g => g.list)
  const locked = !!list && unitLocked(s, list.id)
  // 직접 넣은 목록은 칸을 스스로 나누므로 잠그면 개수도 고정한다
  return list && (!locked || list.slot === LIST_SLOT) ? (
    <ListPanel id={list.id} locked={locked} item={chain.find(g => g.kind === 'item')?.id} />
  ) : null
}

/** 같은 종류만 골랐을 때 그 종류의 속성을 보인다 */
function KindPanel({ els }: { els: El[] }) {
  const only = <T extends El['type']>(type: T) =>
    els.every(e => e.type === type) ? (els as Extract<El, { type: T }>[]) : null
  const text = only('text'),
    shape = only('shape'),
    line = only('line'),
    icon = only('icon'),
    image = only('image')
  let panel: ReactNode = null
  if (text) panel = <TextPanel els={text} />
  else if (shape) panel = <ShapePanel els={shape} />
  else if (line) panel = <LinePanel els={line} />
  else if (icon) panel = <IconPanel els={icon} />
  else if (image?.every(e => !e.logo)) panel = <ImagePanel els={image} />
  else if (image?.length === 1) panel = <LogoPanel el={image[0]} />
  return panel
}
