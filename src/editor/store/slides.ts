/** 슬라이드 넣기, 지우기, 순서 */
import type { Slide } from '../model/types'
import { finishEdit } from './edit'
import { commit, get, set } from './state'

const indexOf = (id: string) => get().doc.slides.findIndex(s => s.id === id)
const replace = (slides: Slide[], cur: string) => commit({ ...get().doc, slides }, { cur, sel: [] })

export function goTo(id: string) {
  finishEdit()
  set({ cur: id, sel: [], deep: false, hover: null, framing: null })
}
export function addSlide(s: Slide) {
  finishEdit()
  const { doc, cur } = get()
  replace(doc.slides.toSpliced(indexOf(cur) + 1, 0, s), s.id)
}
export function removeSlide(id: string) {
  finishEdit()
  const { doc, cur } = get()
  if (doc.slides.length < 2) return
  const rest = doc.slides.filter(s => s.id !== id)
  replace(rest, id === cur ? rest[Math.min(indexOf(id), rest.length - 1)].id : cur)
}
export function moveSlide(id: string, to: number) {
  finishEdit()
  const { doc } = get()
  const from = indexOf(id)
  if (from < 0 || from === to) return
  commit({ ...doc, slides: doc.slides.toSpliced(from, 1).toSpliced(to, 0, doc.slides[from]) })
}
