/** 레이아웃, 무드, 색, 비율: 슬라이드의 디자인을 바꾸는 동작 */
import type { Content, Field } from '../model/content'
import type { Doc, El, IconEl, Slide } from '../model/types'
import type { Size } from '../model/geometry'
import {
  changeLayout,
  isUntouched,
  contentOf,
  defaultRef,
  layoutSlide,
  PROMPT_TEXT,
  PROMPTS,
  putAside,
  rebase,
  shareLogo,
  takeBack,
  type Env
} from '../model/layout'
import type { Ground, Theme } from '../model/theme'
import { dressAll, dressOne, themeOf } from '../model/theme/look'
import * as ops from '../model/ops'
import { loadFonts, plain } from '../richtext'
import type { Reset } from './reset'
import { inScope, type Scope } from './scope'
import { addSlide, commit, envOf, finishEdit, get, initial, isDiverting, reflow, set, slide, type Pane } from '../store'

/** 5장 세트의 구성 */
const STARTER = ['cover-photo', 'causes', 'steps', 'cautions', 'end-summary']
/** 무드를 고를 때 보이는 표지 */
const MOOD_SAMPLE = 'cover-photo'
/** 색은 이름으로 저장되어 바로 따라오고, 이 값들은 다시 배치해야 한다 */
const NEEDS_LAYOUT: (keyof Theme)[] = ['mood', 'titleFont', 'bodyFont', 'logo', 'logoStyle']

/** 글에 쓰인 글자의 글꼴을 불러온다. 모두 있으면 기다릴 것이 없다 */
function fontsFor({ theme, slides }: Doc) {
  const used = slides.flatMap(s => [
    JSON.stringify([s.spare, s.aside, s.asideItems], (key, value: unknown) => (key === 'src' ? undefined : value)),
    ...s.els.map(e => (e.type === 'text' ? plain(e.html) : ''))
  ])
  const text = [...new Set(PROMPT_TEXT + used.join(''))].join('')
  const themes = new Set([theme, ...slides.map(s => themeOf(theme, s))])
  const waits = [...themes].flatMap(t => loadFonts(t, text) ?? [])
  return waits.length ? Promise.all(waits) : undefined
}
const dressed = (doc: Doc, patch: Partial<Theme>, scope: Scope) =>
  scope === 'all' ? dressAll(doc, patch) : dressOne(doc, slide().id, patch)
export const themeReady = (patch: Partial<Theme> = {}, scope: Scope = 'all') =>
  fontsFor(dressed(get().doc, patch, scope))
/** 글 수정은 글꼴이 온 뒤에 마친다 */
async function prepare(patch?: Partial<Theme>, scope?: Scope) {
  await themeReady(patch, scope)
  finishEdit()
}
/** 디자인이 바뀐 슬라이드를 새 디자인(next)에 맞춰 다시 배치한다. old: from을 만들 때의 규칙 가운데 지금과 다른 것 */
function relaid(
  from: Doc,
  next: Doc,
  { adjust = (s: Slide) => s, old }: { adjust?: (s: Slide) => Slide; old?: Partial<Env> } = {}
): Doc {
  const relay = (s: Slide, was: Slide) => {
    const [before, env] = [envOf(from, was), envOf(next, s)]
    if (!old && before.theme === env.theme && from.h === next.h) return s
    return rebase(adjust(s), { before: { ...before, ...old }, env })
  }
  return { ...next, slides: next.slides.map((s, i) => relay(s, from.slides[i])) }
}
/** 아직 열지 않은, 예전 규칙으로 배치한 글을 지금 디자인으로 다시 배치한다 */
export async function renew(from: Doc, next: Doc, old: Partial<Env>): Promise<Doc> {
  await fontsFor(next)
  return relaid(from, next, { old })
}

export async function setTheme(patch: Partial<Theme>, scope: Scope = 'all', key?: string) {
  // 미리 보일 때는 기다리지 않는다. 고를 때 바로 바뀌도록 글꼴만 불러 둔다
  if (NEEDS_LAYOUT.some(k => k in patch)) {
    if (isDiverting()) void themeReady(patch, scope)
    else await prepare(patch, scope)
    const { doc } = get()
    const adjust = (s: Slide) => ('logoStyle' in patch ? shareLogo(s, envOf(doc, s)) : s)
    commit(relaid(doc, dressed(doc, patch, scope), { adjust }), { key })
  } else {
    finishEdit()
    commit(dressed(get().doc, patch, scope), { key })
  }
}
/** 바탕을 바꾸면 색 이름으로 저장된 것은 모두 따라오고, 직접 고른 바탕색은 사라진다 */
export function setGround(ground: Ground, scope: Scope) {
  finishEdit()
  commit(inScope(dressed(get().doc, { ground }, scope), scope, s => ({ ...s, bg: initial(s).bg })))
}
export async function setRatio(to: Size) {
  await prepare()
  const { doc } = get()
  commit(relaid(doc, { ...doc, w: to.w, h: to.h }, { adjust: s => (s.h ? s : ops.stretch(s, doc, to)) }))
}

/* ---------- 레이아웃 ---------- */
export async function openPane(pane: Pane) {
  // 미리보기를 그리려면 글꼴이 먼저 있어야 한다
  if (pane === 'slides' || pane === 'layout') await prepare()
  set(pane === 'layout' ? { pane, sel: [] } : { pane })
}
/** 열린 화면의 메뉴를 다시 누르면 닫는다 */
export const togglePane = (pane: Pane, open: boolean) => (open ? set({ pane: null }) : openPane(pane))
/** 레이아웃으로 만든 새 슬라이드 */
export const newSlide = (id: string, h?: number) => layoutSlide(defaultRef(id), {}, envOf(get().doc, { h }))
/** 무드를 고를 때 보이는 예시 */
export function moodSample(theme: Theme, size: Size) {
  return { slide: layoutSlide(defaultRef(MOOD_SAMPLE), {}, envOf({ ...size, theme })), theme }
}
/** 지금 슬라이드의 내용을 다른 레이아웃에 옮긴 모습 */
export function relaidSlide(id: string) {
  const s = slide()
  // 그림에 맞춘 높이는 다른 레이아웃으로 바꾸면 버린다
  const base = id === s.layout.id ? s : { ...s, h: undefined }
  return changeLayout(base, defaultRef(id), envOf(get().doc, base))
}
export async function addLayout(id: string) {
  await prepare()
  addSlide(newSlide(id))
}
export async function applyLayout(id: string) {
  await prepare()
  commit(relaidSlide(id), { sel: [] })
}
/** 옮기거나 꾸민 것을 버리고 레이아웃의 처음 모양으로 */
export const layoutReset = (s: Slide): Reset =>
  isUntouched(s, envOf(get().doc, s)) ? null : () => applyLayout(slide().layout.id)
/** 레이아웃과 내용을 함께 바꾼다. 같은 레이아웃이면 직접 옮기거나 꾸민 것을 지킨다. 슬라이드가 없어졌으면 false */
export async function recompose(id: string, layout: string, content: Content) {
  const find = () => get().doc.slides.findIndex(s => s.id === id)
  if (find() < 0) return false
  await loadFonts(themeOf(get().doc.theme, get().doc.slides[find()]), PROMPT_TEXT + plain(JSON.stringify(content)))
  finishEdit()
  const at = find()
  if (at < 0) return false
  const { doc, cur } = get()
  const s = doc.slides[at]
  const base = layout === s.layout.id ? s : changeLayout({ ...s, h: undefined }, defaultRef(layout), envOf(doc, s))
  commit({ ...doc, slides: doc.slides.with(at, reflow(base, base, { content })) }, cur === id ? { sel: [] } : {})
  return true
}
/** 레이아웃의 글 한 자리를 켜거나 끈다 */
export async function setField(field: Field, on: boolean) {
  await prepare()
  const s = slide()
  const html = on ? (s.aside?.[field]?.html ?? PROMPTS[field]) : ''
  const next = reflow(s, s, { content: { ...contentOf(s), [field]: html } })
  commit(on ? takeBack(next, field) : { ...next, aside: putAside(s, field, id => initial().els.get(id)) })
}

/** 레이아웃과 내용을 정해 만든 글 */
export async function draftDoc(
  theme: Theme,
  { w, h }: Size,
  drafts: { layout: string; content: Content; h?: number }[]
): Promise<Doc> {
  await loadFonts(theme, PROMPT_TEXT + plain(JSON.stringify(drafts)))
  const doc: Doc = { v: 14, w, h, theme, slides: [] }
  return {
    ...doc,
    slides: drafts.map(({ layout, content, h: own }) => ({
      ...layoutSlide(defaultRef(layout), content, envOf(doc, { h: own })),
      ...(own && { h: own })
    }))
  }
}
export const starterDoc = (theme: Theme, size: Size) =>
  draftDoc(
    theme,
    size,
    STARTER.map(layout => ({ layout, content: {} }))
  )

/* ---------- 내용 ---------- */
export function replaceAll(find: string, to: string) {
  finishEdit()
  const { doc } = get()
  const replaced = (s: Slide) => {
    const next = ops.replaceText(s, find, to)
    return next === s ? s : reflow(next, s)
  }
  commit({ ...doc, slides: doc.slides.map(replaced) })
}
/** 슬라이드를 모두 바꾼다 */
export function replaceDoc(doc: Doc) {
  finishEdit()
  commit(doc, { cur: doc.slides[0].id, sel: [] })
}
/** 표시에 따라 색이 정해지므로 다시 배치한다 */
export function setMark(els: IconEl[], iconOf: (el: El) => string) {
  const s = slide()
  const next = ops.mapEls(s, new Set(els.map(e => e.id)), e => ({ ...e, icon: iconOf(e) }) as El)
  commit(reflow(next, s))
}
