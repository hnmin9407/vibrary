/** 선택과 글 고치기. 다른 동작을 하면 고치던 글이 먼저 저장된다 */
import type { Doc } from '../model/types'
import { elOf, normalize, type Unit } from '../model/groups'
import { patchEl, removeUnits } from '../model/ops'
import { clean, plain, type Picked } from '../richtext'
import { reflow } from './design'
import { requestFit } from './fit'
import { commit, get, isDiverting, notify, set, settled, size, slide, stepBack, stepForward, withSlide } from './state'

/** 고치는 칸의 내용을 읽는 함수. 칸이 열려 있을 때만 있다 */
let readDraft: (() => string) | null = null
let opening: Picked | null = null

export const bindDraft = (read: () => string) => {
  readDraft = read
}
export const touchDraft = notify
/** 다시 열 때 고를 범위. 한 번만 준다 */
export function openAt() {
  const at = opening
  opening = null
  return at
}

/** 끝에 남은 빈 줄은 뺀다 */
const draftHtml = () => (readDraft ? clean(readDraft()).replace(/(<br>)+((<\/\w+>)*)$/, '$2') : null)
/** 고치는 중인 요소와 바뀐 글. 바뀐 것이 없으면 null */
function pendingEdit() {
  const { editing } = get()
  const el = editing ? elOf(slide(), editing) : undefined
  const html = editing ? draftHtml() : null
  return el?.type === 'text' && html !== null && clean(el.html) !== html ? { id: el.id, html } : null
}

/** at을 주지 않으면 누른 자리에 커서를 둔다 */
export function startEdit(id: string, at: Picked | null = null) {
  finishEdit()
  opening = at
  set({ sel: [id], editing: id, session: get().session + 1, deep: true })
}
export function finishEdit() {
  // 미리 보이는 동안에는 고치는 칸을 열어 둔다
  if (!get().editing || isDiverting()) return
  const edit = pendingEdit()
  readDraft = null
  set({ editing: null })
  if (!edit) return
  // 글을 모두 지우면 빈 요소를 남기지 않는다
  if (!plain(edit.html).trim()) {
    const rest = removeUnits(slide(), [edit.id], size())
    return commit(reflow(rest, slide()), { sel: [] })
  }
  commit(reflow(patchEl(slide(), edit.id, { html: edit.html }), slide()))
  requestFit(edit.id)
}
/** 고치는 중인 글까지 담은 저장용 내용 */
export function snapshot(): Doc {
  const doc = settled()
  const edit = pendingEdit()
  return edit && plain(edit.html).trim() ? withSlide(patchEl(slide(doc), edit.id, { html: edit.html }), doc) : doc
}

export const undo = () => {
  finishEdit()
  stepBack()
}
export const redo = () => {
  finishEdit()
  stepForward()
}
export const select = (units: Unit[], deep = false) => {
  finishEdit()
  set({ sel: normalize(slide(), units), deep, framing: null })
}
/** 사진의 보이는 부분을 끌어 맞춘다 */
export const startFraming = (id: string) => {
  select([id], true)
  set({ framing: id })
}
export const toggle = (unit: Unit) => {
  const { sel } = get()
  select(sel.includes(unit) ? sel.filter(u => u !== unit) : [...sel, unit])
}
