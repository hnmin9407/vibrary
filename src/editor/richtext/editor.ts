/** 글을 고치는 칸: 고른 범위, 꾸밈 적용, 칸 안에서의 되돌리기 */
import { useSyncExternalStore } from 'react'
import { MERGE_MS } from '../config'
import { length, paint, parse, slice, toHtml, type Run, type Style } from '../model/runs'
import { withMarks } from './html'
import { lengthOf, rangeOf, toIndex } from './position'

/** 고른 범위 [a, b). 같으면 커서만 있다 */
interface Pick {
  a: number
  b: number
}
export interface Picked extends Pick {
  focus: boolean
}
interface Snap extends Pick {
  html: string
}

/** 패널의 입력칸을 쓰는 동안 고른 글자를 표시하는 이름(stage.css의 ::highlight) */
const HIGHLIGHT = 'picked'

let node: HTMLElement | null = null
/** 꾸밈을 미리 보이는 동안 간직하는 원래 글 */
let original: string | null = null
/** 미리 보이는 꾸밈을 뺀 글 */
export const draft = () => original ?? node?.innerHTML ?? ''
/** 패널의 입력칸을 누르는 동안에도 기억한다 */
let pick: Pick = { a: 0, b: 0 }
let history: Snap[] = []
let position = 0
let typedAt = 0

const listeners = new Set<() => void>()
let version = 0
const changed = () => {
  version++
  listeners.forEach(f => f())
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
/** 고른 범위나 글이 바뀔 때마다 다시 그린다 */
export const useLiveText = () => useSyncExternalStore(subscribe, () => version)

/* ---------- 고른 범위 ---------- */
/** 입력칸으로 초점이 옮겨 가 브라우저의 선택 표시가 사라져도, 고른 글자를 같은 색으로 보여 준다 */
function keepShown() {
  const selection = getSelection()
  const inside = !!node && !!selection?.rangeCount && node.contains(selection.anchorNode)
  if (!node || inside || pick.a === pick.b) CSS.highlights.delete(HIGHLIGHT)
  else CSS.highlights.set(HIGHLIGHT, new Highlight(rangeOf(node, pick.a, pick.b)))
}
/** 브라우저의 선택을 읽어 온다. 알림(selectionchange)은 조금 늦게 오므로 쓰기 직전에도 부른다 */
function sync(): boolean {
  const selection = getSelection()
  if (!node || !selection?.rangeCount || !node.contains(selection.anchorNode) || !node.contains(selection.focusNode))
    return false
  const range = selection.getRangeAt(0)
  const a = toIndex(node, range.startContainer, range.startOffset)
  const b = toIndex(node, range.endContainer, range.endOffset)
  if (a === pick.a && b === pick.b) return false
  pick = { a, b }
  return true
}
function choose(root: HTMLElement, { a, b, focus }: Picked) {
  pick = { a, b }
  const selection = getSelection()!
  if (focus) {
    root.focus({ preventScroll: true })
    selection.removeAllRanges()
    selection.addRange(rangeOf(root, a, b))
  } else if (root.contains(selection.anchorNode)) {
    // 막대는 초점만 가져가고 선택은 글에 남긴다. 글을 바꾸면 틀린 자리가 되므로 지운다
    selection.removeAllRanges()
  }
  keepShown()
}
document.addEventListener('selectionchange', () => {
  if (!node) return
  if (sync()) changed()
  keepShown()
})

/* ---------- 열고 닫기 ---------- */
/** 누른 자리의 글자 번호. 글 밖을 눌렀으면 맨 끝 */
function indexAt(root: HTMLElement, point: { x: number; y: number } | null) {
  const range = point && document.caretRangeFromPoint(point.x, point.y)
  return range && root.contains(range.startContainer)
    ? toIndex(root, range.startContainer, range.startOffset)
    : lengthOf(root)
}
export function openEditor(root: HTMLElement, html: string, at: Picked | null, caret: { x: number; y: number } | null) {
  node = root
  root.innerHTML = withMarks(html)
  // 고르자마자 패널로 옮겨 가면 선택 알림이 오기 전에 칸을 떠난다
  root.addEventListener('blur', sync)
  if (at) choose(root, at)
  else {
    root.focus({ preventScroll: true })
    const i = indexAt(root, caret)
    choose(root, { a: i, b: i, focus: true })
  }
  history = [{ html, ...pick }]
  position = 0
  typedAt = 0
  changed()
}
export function closeEditor(root: HTMLElement) {
  if (node !== root) return
  node = null
  original = null
  pick = { a: 0, b: 0 }
  keepShown()
  changed()
}

/* ---------- 고른 글자 ---------- */
/** 고치는 중인 글에서 꾸밈을 바꿀 대상. 끌어 고른 글자가 없거나 전부를 골랐으면 part는 false */
export function target(): { runs: Run[]; part: boolean } | null {
  if (!node) return null
  sync()
  const runs = parse(draft())
  const { a, b } = pick
  const part = a !== b && !(a === 0 && b >= length(runs))
  return { runs: part ? slice(runs, a, b) : runs, part }
}
/** 숫자 입력칸이나 막대를 쓰는 중이면 초점을 빼앗지 않는다 */
const mayFocus = () => !document.activeElement?.matches('.props input')
export function picked(): Picked {
  sync()
  return { ...pick, focus: mayFocus() }
}
/** 글을 바꾸고 고른 범위는 그대로 둔다 */
function rewrite(html: string) {
  const at = picked()
  node!.innerHTML = html
  choose(node!, at)
}
const painted = (style: Style, { a, b }: { a?: number; b?: number }) =>
  withMarks(toHtml(paint(parse(draft()), style, a, b)))
/** 끌어 고른 글자에만 적용한다 */
export function paintPicked(style: Style) {
  if (!node) return
  rewrite(painted(style, picked()))
  record(false)
}
/** 고른 글자에, 고른 것이 없으면 전체에 꾸밈을 보이기만 한다 */
export function tryPaint(style: Style) {
  const goal = target()
  if (!node || !goal) return
  const html = painted(style, goal.part ? pick : {})
  original ??= node.innerHTML
  rewrite(html)
}
export function restoreText() {
  if (!node || original === null) return
  rewrite(original)
  original = null
}

/* ---------- 칸 안에서의 되돌리기 ---------- */
export function record(typing: boolean) {
  if (!node) return
  sync()
  const snap = { html: toHtml(parse(node.innerHTML)), ...pick }
  const now = Date.now()
  // 이어서 친 글자는 한 단계로 묶는다
  const joined = typing && now - typedAt < MERGE_MS.typing && position > 0 && position === history.length - 1
  if (!joined) position++
  history = [...history.slice(0, position), snap]
  typedAt = typing ? now : 0
  changed()
}
/** 이 칸에서 더 되돌릴 것이 없으면 false */
export function travelText(dir: 1 | -1): boolean {
  const snap = history[position + dir]
  if (!node || !snap) return false
  position += dir
  typedAt = 0
  node.innerHTML = withMarks(snap.html)
  const end = lengthOf(node)
  choose(node, { a: Math.min(snap.a, end), b: Math.min(snap.b, end), focus: true })
  changed()
  return true
}
