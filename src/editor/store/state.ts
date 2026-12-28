/** 편집기의 상태, 되돌리기 기록 */
import { useSyncExternalStore } from 'react'
import { HISTORY_LIMIT, MERGE_MS, RATIOS, TOAST_MS } from '../config'
import type { Doc, Rect, Slide } from '../model/types'
import { pageOf, type Size } from '../model/geometry'
import type { Unit } from '../model/groups'
import type { Guide } from '../model/snap'
import { BLANK } from '../model/layout'
import { color, DEFAULT_THEME, type Theme } from '../model/theme'
import { themeOf } from '../model/theme/look'

/** 왼쪽에 열린 화면. layout은 지금 슬라이드의 레이아웃 바꾸기 */
export type Pane = 'elements' | 'slides' | 'layers' | 'common' | 'replace' | 'versions' | 'layout'
/** 거래처의 디자인. 공통 설정을 되돌리면 이 값이 된다 */
export interface House {
  theme: Theme
  size: Size
}
export const DEFAULT_HOUSE: House = { theme: DEFAULT_THEME, size: RATIOS[0] }
interface State {
  doc: Doc
  house: House
  cur: string
  sel: Unit[]
  /** 레이어 목록 등에서 일부러 고른 것. 위에 다른 요소가 있어도 끌 수 있다 */
  deep: boolean
  /** 글을 고치는 중인 요소 */
  editing: string | null
  /** 보이는 부분을 맞추는 중인 사진 */
  framing: string | null
  /** 고치는 칸을 새로 열 때마다 1씩 는다 */
  session: number
  guides: Guide[]
  marquee: Rect | null
  hover: Unit | null
  canUndo: boolean
  canRedo: boolean
  toast: string
  /** 왼쪽에 연 화면. 닫았으면 null */
  pane: Pane | null
  /** 오른쪽 속성 패널을 폄 */
  props: boolean
}
type Step = Pick<State, 'doc' | 'cur' | 'sel'>

const past: Step[] = []
const future: Step[] = []
/** 끌기 등 진행 중인 동작의 시작 상태 */
let base: Step | null = null
let diverting = false
let merge: { key: string; at: number } | null = null
/** 한 단계로 묶는 중인 동작들. stepped: 되돌릴 단계를 이미 남겼다 */
let bundled: { stepped: boolean } | null = null

const { w, h } = RATIOS[0]
/** 저장한 작업을 읽기 전의 빈 문서 */
const first: Doc = {
  v: 14,
  w,
  h,
  theme: DEFAULT_THEME,
  slides: [{ id: 'first', bg: color('paper'), els: [], groups: {}, layout: BLANK, spare: {} }]
}
let state: State = {
  doc: first,
  house: DEFAULT_HOUSE,
  cur: first.slides[0].id,
  sel: [],
  deep: false,
  editing: null,
  framing: null,
  session: 0,
  guides: [],
  marquee: null,
  hover: null,
  canUndo: false,
  canRedo: false,
  toast: '',
  pane: null,
  props: false
}

/* ---------- 읽기 ---------- */
const listeners = new Set<() => void>()
export const notify = () => listeners.forEach(f => f())
export const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const get = () => state
export const set = (patch: Partial<State>) => {
  state = { ...state, ...patch, canUndo: past.length > 0, canRedo: future.length > 0 }
  notify()
}
export const slide = (doc = state.doc) => doc.slides.find(s => s.id === state.cur)!
/** 지금 슬라이드의 크기 */
export const size = (): Size => pageOf(state.doc, slide())
/** 바뀐 것이 없으면 같은 문서를 돌려줘 되돌리기에 빈 단계가 남지 않는다 */
export const withSlide = (s: Slide, doc = state.doc): Doc =>
  s === slide(doc) ? doc : { ...doc, slides: doc.slides.map(o => (o.id === s.id ? s : o)) }
export const useEditor = <T>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state))
export const useSlide = () => useEditor(s => slide(s.doc))
/** 지금 슬라이드의 이름. 몇 번째인지로 부른다 */
export const useSlideName = () => useEditor(s => `슬라이드 ${s.doc.slides.indexOf(slide(s.doc)) + 1}`)
/** 지금 슬라이드의 디자인 */
export const useTheme = () => useEditor(s => themeOf(s.doc.theme, slide(s.doc)))

/* ---------- 바꾸기와 되돌리기 ---------- */
const step = (): Step => ({ doc: state.doc, cur: state.cur, sel: state.sel })

interface CommitOptions {
  sel?: Unit[]
  cur?: string
  key?: string
}
/** 한 번의 동작 = 되돌리기 한 단계. key가 같은 연속 동작(색 고르기, 방향키 누르고 있기)은 한 단계로 합친다 */
export function commit(next: Slide | Doc, { sel, cur, key }: CommitOptions = {}) {
  const doc = 'slides' in next ? next : withSlide(next)
  if (diverting) return show(doc)
  const from = base ?? step()
  const now = Date.now()
  const joined = bundled ? bundled.stepped : key && merge?.key === key && now - merge.at < MERGE_MS.change
  base = null
  if (!joined && doc !== from.doc) {
    past.push(from)
    if (past.length > HISTORY_LIMIT) past.shift()
    future.length = 0
    if (bundled) bundled.stepped = true
  }
  merge = key ? { key, at: now } : null
  set({ doc, guides: [], ...(cur && { cur }), ...(sel && { sel, deep: false }) })
}
/** 다음 동작을 새 단계로 시작한다 */
export const endMerge = () => {
  merge = null
}
/** 차례로 하는 동작들을 되돌리기 한 단계로 묶는다 */
export async function asOne(runs: (() => unknown)[]) {
  bundled = { stepped: false }
  try {
    for (const run of runs) await run()
  } finally {
    bundled = null
    endMerge()
  }
}

/** 끄는 동안 보여 주기만 한다. commit 하거나 cancel 하기 전까지 되돌리기에 남지 않는다 */
function show(doc: Doc, guides: Guide[] = []) {
  base ??= step()
  set({ doc, guides })
}
export const preview = (s: Slide, guides?: Guide[]) => show(withSlide(s), guides)
/** 이 동작이 하는 commit을 확정하지 않고 보이기만 한다 */
export function divert(run: () => void) {
  diverting = true
  try {
    run()
  } finally {
    diverting = false
  }
}
export const isDiverting = () => diverting
export const previewing = () => base !== null
/** 확정된 문서. 미리 보이는 중이면 그 전의 문서 */
export const settled = () => base?.doc ?? get().doc
export function cancel() {
  if (!base) return
  const { doc } = base
  base = null
  set({ doc, guides: [], marquee: null })
}

function travel(from: Step[], to: Step[]) {
  if (base) return cancel()
  const target = from.pop()
  if (!target) return
  to.push(step())
  merge = null
  set({ ...target, editing: null, framing: null, deep: false, guides: [], hover: null })
}
export const stepBack = () => travel(past, future)
export const stepForward = () => travel(future, past)

export function load(doc: Doc, house = state.house) {
  past.length = 0
  future.length = 0
  base = null
  merge = null
  set({ doc, house, cur: doc.slides[0].id, sel: [], editing: null, framing: null, deep: false })
}

/* ---------- 화면 표시 ---------- */
export const ui = (patch: Partial<Pick<State, 'marquee' | 'hover'>>) => set(patch)
let toastTimer = 0
export function toast(message: string) {
  clearTimeout(toastTimer)
  set({ toast: message })
  toastTimer = window.setTimeout(() => set({ toast: '' }), TOAST_MS)
}
