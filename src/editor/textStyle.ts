/** 글자 꾸밈을 읽고 바꾼다. 끌어 고른 글자가 있으면 그 글자만, 없으면 글 상자 전체가 대상이다. */
import type { Align, TextEl } from './model/types'
import { anchor, round } from './model/geometry'
import { elOf } from './model/groups'
import { mapEls, patchEl } from './model/ops'
import { formatOf, paint, parse, toHtml, type Format, type Style } from './model/runs'
import type { Reset } from './actions'
import { loadFamilies, paintPicked, picked, plain, target, tryPaint } from './richtext'
import { commit, finishEdit, get, initial, isDiverting, measure, requestFit, slide, startEdit } from './store'

/** 크기를 바꾸며 글자 간격을 반올림할 때 생기는 차이 */
const LS_ERROR = 0.02

export interface TextChange {
  ff?: string
  fw?: number
  color?: string
  fs?: number
  /** 형광펜. null이면 지운다 */
  hl?: string | null
  ul?: boolean
}

export function currentFormat(els: TextEl[]): Format {
  const editing = get().editing
  const live = editing ? target() : null
  return formatOf(els.map(el => ({ base: el, runs: live && el.id === editing ? live.runs : parse(el.html) })))
}

/** 이 글에 쓸 글꼴 파일을 불러온다 */
export const fontReady = (els: TextEl[], family: string) =>
  loadFamilies([family], els.map(el => plain(el.html)).join(''))

function inlineStyle({ fs, hl, ...same }: TextChange, base: TextEl): Style {
  const style: Style = { ...same }
  if (fs !== undefined) style.k = Math.round((fs / base.fs) * 1e5) / 1e5
  if (hl !== undefined) style.hl = hl ?? undefined
  return style
}

/**
 * 상자 전체를 바꾼다. 글꼴·굵기·색·크기는 상자의 값으로 저장하고, 일부에 따로 준 같은 꾸밈은 지워
 * 보이는 글자가 빠짐없이 바뀌게 한다. 형광펜과 밑줄은 상자에 값이 없으므로 글자에 직접 준다.
 */
function changeBox(el: TextEl, { hl, ul, ...box }: TextChange): TextEl {
  const inline: Style = inlineStyle({ hl, ul }, el)
  if (hl === undefined) delete inline.hl
  if (ul === undefined) delete inline.ul
  for (const key of Object.keys(box)) inline[key === 'fs' ? 'k' : (key as 'ff' | 'fw' | 'color')] = undefined
  const next = { ...el, ...box, html: toHtml(paint(parse(el.html), inline)) }
  if (box.fs) next.ls = round((el.ls * box.fs) / el.fs)
  return next
}

const updateTexts = (els: TextEl[], change: (el: TextEl) => TextEl, key?: string) => {
  const ids = new Set(els.map(el => el.id))
  commit(
    mapEls(slide(), ids, el => change(el as TextEl)),
    { key: key && key + els[0].id }
  )
  ids.forEach(id => requestFit(id))
}

/** 요소마다 다르게 바꾸려면 요소를 받아 바꿀 값을 돌려주는 함수를 준다 */
export function applyStyle(els: TextEl[], change: TextChange | ((el: TextEl) => TextChange), key?: string) {
  const changeOf = typeof change === 'function' ? change : () => change
  const editing = get().editing
  if (editing && isDiverting()) return tryPaint(inlineStyle(changeOf(els[0]), els[0]))
  if (editing && target()?.part) return paintPicked(inlineStyle(changeOf(els[0]), els[0]))
  const reopen = editing ? picked() : null
  finishEdit()
  updateTexts(els, el => changeBox(el, changeOf(el)), key)
  if (editing && reopen && elOf(slide(), editing)) startEdit(editing, reopen)
}

export const setSpacing = (els: TextEl[], change: Partial<Pick<TextEl, 'lh' | 'ls'>>, key: string) =>
  updateTexts(els, el => ({ ...el, ...change }), key)

export const setAlign = (els: TextEl[], alignOf: (el: TextEl) => Align) =>
  updateTexts(els, el => {
    const align = alignOf(el)
    const box = measure(el.id)
    return el.hug && box ? { ...el, align, x: el.x + box.x + anchor(align, box.w) } : { ...el, align }
  })

/** 글자 값을 저마다의 처음 값으로 되돌린다 */
export function resetTexts(els: TextEl[]) {
  const { els: starts } = initial()
  const start = (el: TextEl) => starts.get(el.id) as TextEl
  type Key = keyof TextChange
  const styleOf = (el: TextEl, key: Key) => (key === 'hl' ? null : key === 'ul' ? false : start(el)[key])
  const isChanged = (el: TextEl, key: Key) => currentFormat([el])[key] !== styleOf(el, key)
  // 글자 간격은 크기를 따라 함께 커지고 작아진다
  const spacing = (el: TextEl) => round((start(el).ls * el.fs) / start(el).fs)
  return {
    style: (key: Key): Reset =>
      els.some(el => isChanged(el, key)) ? () => applyStyle(els, el => ({ [key]: styleOf(el, key) })) : null,
    lh: (els.some(el => el.lh !== start(el).lh)
      ? () => updateTexts(els, el => ({ ...el, lh: start(el).lh }))
      : null) as Reset,
    ls: (els.some(el => Math.abs(el.ls - spacing(el)) > LS_ERROR)
      ? () => updateTexts(els, el => ({ ...el, ls: spacing(el) }))
      : null) as Reset,
    align: (els.some(el => el.align !== start(el).align) ? () => setAlign(els, el => start(el).align) : null) as Reset
  }
}

/** 일부에만 준 꾸밈이 없는지. 쓰는 중에는 아직 모른다 */
export const isPlain = (els: TextEl[]) =>
  !get().editing && els.every(el => parse(el.html).every(run => !Object.keys(run.s).length))

export function clearStyle(els: TextEl[]) {
  finishEdit()
  updateTexts(els, el => ({ ...el, html: toHtml([{ t: plain(el.html), s: {} }]) }))
}

export function stopWrapping(id: string) {
  finishEdit()
  const el = elOf(slide(), id)
  if (el?.type !== 'text') return
  commit(patchEl(slide(), id, { hug: true, x: el.x + anchor(el.align, el.w) }))
  requestFit(id)
}
