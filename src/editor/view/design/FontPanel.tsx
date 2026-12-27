/** 글꼴. 공통과 슬라이드 패널이 함께 쓴다 */
import { FONTS } from '../../fonts'
import { cssFont, fontsOf } from '../../model/theme'
import { MOODS } from '../../model/theme/moods'
import { resetTo, setTheme, themeReady } from '../../actions'
import { FontSelect } from '../FontSelect'
import { Section } from '../Section'
import { useDesign } from '../useDesign'

/** 무드가 정한 글꼴. 어떤 글꼴인지 이름을 함께 보인다 */
const moodFont = (family: string) => [
  { value: '', name: `${FONTS.find(f => f.family === family)!.name} (무드 글꼴)`, fontFamily: cssFont(family) }
]

export const FontPanel = () => (
  <Section title="글꼴">
    <FontFields />
  </Section>
)
export function FontFields() {
  const { scope, theme, base, slides } = useDesign()
  const fonts = fontsOf(theme)
  const field = (key: 'titleFont' | 'bodyFont', shown: string) => {
    const patch = (family: string | null) => ({ [key]: family || null })
    const set = (family: string | null) => setTheme(patch(family), scope)
    const mixed = scope === 'all' && slides.some(s => s.look && key in s.look)
    return {
      shown,
      value: mixed ? 'mixed' : (theme[key] ?? ''),
      shared: moodFont(MOODS[theme.mood][key]),
      set,
      reset: resetTo(theme[key], base[key], set),
      ready: (family: string) => themeReady(patch(family), scope)
    }
  }
  return (
    <>
      <FontSelect label="제목 글꼴" {...field('titleFont', fonts.title)} />
      <FontSelect label="본문 글꼴" {...field('bodyFont', fonts.body)} />
    </>
  )
}
