/** 화면에 그리기 전에 글이 차지할 크기를 잰다 */
import { FONT_WAIT_MS, WEIGHTS } from '../config'
import { isHeld, loadHeld } from '../fonts'
import type { TextEl } from '../model/types'
import type { Size } from '../model/geometry'
import { fontsOf, themeVars, type Theme } from '../model/theme'
import { textStyle } from './css'

/** 숫자로 적힌 값 가운데 px 단위인 것 */
const IN_PX = new Set(['width', 'fontSize', 'letterSpacing'])
let ruler: HTMLDivElement | null = null

function openRuler() {
  if (ruler) return ruler
  ruler = document.createElement('div')
  ruler.className = 'ruler'
  ruler.append(document.createElement('div'))
  document.body.append(ruler)
  return ruler
}
export function textMeasurer(theme: Theme) {
  const vars = Object.entries(themeVars(theme))
  return (el: TextEl): Size => {
    const outer = openRuler()
    for (const [name, value] of vars) outer.style.setProperty(name, value)
    const box = outer.firstElementChild as HTMLDivElement
    box.removeAttribute('style')
    const style = Object.entries(textStyle(el)).filter(([, value]) => value !== undefined)
    Object.assign(
      box.style,
      Object.fromEntries(
        style.map(([name, value]) => [name, IN_PX.has(name) && value !== 'max-content' ? `${value}px` : `${value}`])
      )
    )
    box.innerHTML = `<span>${el.html}</span>`
    const { height } = box.getBoundingClientRect()
    // 칸보다 긴 낱말은 끊지 않았을 때의 폭을 알려 준다
    box.style.overflowWrap = 'normal'
    return { w: box.scrollWidth, h: height }
  }
}
/** 글꼴마다 이미 불러온 글자 */
const loaded = new Map<string, Set<string>>()
const lettersOf = (family: string) => loaded.get(family) ?? new Set<string>()
const isLoaded = (family: string, text: string) => [...text].every(letter => lettersOf(family).has(letter))
const remember = (family: string, text: string) => loaded.set(family, new Set([...lettersOf(family), ...text]))

/** 글꼴이 오기 전에 재면 크기가 틀리므로 먼저 불러온다 */
export async function loadFamilies(families: string[], text: string) {
  const load = async () => {
    if (families.some(isHeld)) await loadHeld()
    const wanted = families.flatMap(family =>
      WEIGHTS.map(w => document.fonts.load(`${w.value} 20px "${family}"`, text))
    )
    await Promise.allSettled(wanted)
    for (const family of families) remember(family, text)
  }
  await Promise.race([load().catch(() => {}), new Promise(resolve => setTimeout(resolve, FONT_WAIT_MS))])
}
/** 이미 불러왔으면 기다릴 것이 없다 */
export function loadFonts(theme: Theme, text: string): Promise<void> | undefined {
  const { title, body } = fontsOf(theme)
  const missing = [...new Set([title, body])].filter(family => !isLoaded(family, text))
  return missing.length ? loadFamilies(missing, text) : undefined
}
