/** 모든 슬라이드에 함께 적용되는 설정 */
import { Stamp, Trash2 } from 'lucide-react'
import { RATIOS, ratioOf } from '../../config'
import { themeVars } from '../../model/theme'
import { useEditor } from '../../store'
import { pickFile, resetTo, setRatio, setTheme } from '../../actions'
import { BackdropPanel } from '../design/BackdropPanel'
import { OverlayPanel } from '../design/OverlayPanel'
import { ColorPanel } from '../design/ColorPanel'
import { FontPanel } from '../design/FontPanel'
import { MoodPanel } from '../design/MoodPanel'
import { Choice, IconButton, PaneHead } from '../fields'
import { PanelContext } from '../folds'
import { LogoFields } from '../LogoFields'
import { FoldAll, Section } from '../Section'
import { ScopeContext } from '../useDesign'

const RATIO_OPTIONS = RATIOS.map(r => ({ value: r.name, name: r.name }))

export function CommonPanel() {
  const theme = useEditor(s => s.doc.theme)
  return (
    <ScopeContext value="all">
      <PanelContext value="common">
        <PaneHead title="공통">
          <FoldAll />
        </PaneHead>
        <div className="scroll" style={themeVars(theme)}>
          <MoodPanel />
          <RatioPanel />
          <ColorPanel />
          <FontPanel />
          <BackdropPanel />
          <OverlayPanel />
          <LogoPanel />
        </div>
      </PanelContext>
    </ScopeContext>
  )
}

function RatioPanel() {
  const ratio = useEditor(s => ratioOf(s.doc))
  const house = useEditor(s => ratioOf(s.house.size))
  const set = (name: string) => setRatio(RATIOS.find(r => r.name === name)!)
  return (
    <Section title="비율">
      <Choice label="비율" value={ratio} options={RATIO_OPTIONS} set={set} reset={resetTo(ratio, house, set)} />
    </Section>
  )
}

function LogoPanel() {
  const logo = useEditor(s => s.doc.theme.logo)
  return (
    <Section title="로고">
      <LogoButton />
      {logo && <LogoFields />}
    </Section>
  )
}

function LogoButton() {
  const logo = useEditor(s => s.doc.theme.logo)
  return (
    <div className="row">
      <button className="btn" onClick={() => pickFile({ shared: true })}>
        {logo ? (
          <img src={logo.src} alt="로고" />
        ) : (
          <>
            <Stamp size={16} />
            로고 추가
          </>
        )}
      </button>
      {logo && (
        <IconButton label="로고 삭제" onClick={() => setTheme({ logo: null })}>
          <Trash2 size={15} />
        </IconButton>
      )}
    </div>
  )
}
