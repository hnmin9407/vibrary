/** 글 전체의 메인색들. 하나만 골라 보이고, 나머지는 theme.mains에 남는다 */
import { mainsOf } from '../model/theme'
import { commit, finishEdit, get } from '../store'
import { setTheme } from './design'

const mainsNow = () => [...mainsOf(get().doc.theme)]
/** 따로 색을 정한 슬라이드는 그대로 둔다 */
function wear(main: string, mains: string[]) {
  finishEdit()
  const { doc } = get()
  commit({ ...doc, theme: { ...doc.theme, main, mains } })
}
/** 이 색으로 모든 슬라이드를 본다 */
export function showMain(main: string) {
  if (get().doc.theme.main !== main) wear(main, mainsNow())
}
/** 고친 색을 바로 보인다. 아직 없는 칸이면 더한다 */
export const setMain = (index: number, main: string) => {
  const mains = mainsNow()
  mains.splice(index, 1, main)
  return setTheme({ main, mains }, 'all', `main ${index}`)
}
export const addMain = (main: string) => wear(main, [...mainsNow(), main])
/** 보고 있던 색을 지우면 첫 색을 보인다 */
export function dropMain(index: number) {
  const { main } = get().doc.theme
  const mains = mainsNow().filter((_, i) => i !== index)
  wear(mains.includes(main) ? main : mains[0], mains)
}
