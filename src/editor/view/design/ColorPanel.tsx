/** 메인색. 글 전체에는 여러 개를 두고 하나씩 골라 본다 */
import { Plus, Trash2 } from 'lucide-react'
import { addMain, dropMain, resetTo, setMain, setTheme, showMain } from '../../actions'
import { mainsOf, PALETTE } from '../../model/theme'
import { ColorField } from '../color/ColorField'
import { BRAND_COLORS, colorName } from '../color/swatches'
import { IconButton } from '../fields'
import { Section } from '../Section'
import { useDesign } from '../useDesign'

/** 처음부터 보이는 칸의 수 */
const SLOTS = 2
const mainName = (index: number) => (index ? `색 ${index + 1}` : '메인색')
/** 되돌아갈 디자인에서 정한 색을 먼저 권한다 */
function useGroups() {
  const colors = mainsOf(useDesign().base)
  return colors.length > 1 ? [{ name: '정한 색', colors }, ...BRAND_COLORS] : BRAND_COLORS
}

export function ColorPanel() {
  const { scope } = useDesign()
  return (
    <Section title="색">
      {scope === 'all' ? <Mains /> : <OwnMain />}
      <div className="palette">
        {PALETTE.map(c => (
          <i key={c} data-tip={colorName(c)} style={{ background: c }} />
        ))}
      </div>
    </Section>
  )
}

/** 지금 슬라이드의 색 */
function OwnMain() {
  const groups = useGroups()
  const { scope, theme, base } = useDesign()
  return (
    <ColorField
      label={mainName(0)}
      solid
      groups={groups}
      value={theme.main}
      set={main => main && setTheme({ main }, scope, 'main')}
      reset={resetTo(theme.main, base.main, main => setTheme({ main }, scope))}
    />
  )
}
/** 모든 슬라이드의 색들 */
export function Mains() {
  const { theme, base } = useDesign()
  const groups = useGroups()
  const mains = mainsOf(theme)
  const next = groups.flatMap(g => g.colors).find(c => !mains.includes(c))
  const reset = resetTo(mains.join(), mainsOf(base).join(), () => setTheme({ main: base.main, mains: base.mains }))
  const slots = Array.from({ length: Math.max(SLOTS, mains.length) }, (_, i) => mains[i] ?? null)
  return (
    <>
      {slots.map((main, i) => (
        <div className="main-color" key={i}>
          <div onClickCapture={() => main && showMain(main)}>
            <ColorField
              label={mainName(i)}
              solid
              groups={groups}
              none={main ? undefined : '없음'}
              value={main}
              set={to => to && setMain(i, to)}
              reset={i ? null : reset}
            />
          </div>
          {i > 0 && main && (
            <IconButton label={`${mainName(i)} 지우기`} onClick={() => dropMain(i)}>
              <Trash2 size={15} />
            </IconButton>
          )}
        </div>
      ))}
      {mains.length >= SLOTS && next && (
        <button className="btn" onClick={() => addMain(next)}>
          <Plus size={16} />색 추가
        </button>
      )}
    </>
  )
}
