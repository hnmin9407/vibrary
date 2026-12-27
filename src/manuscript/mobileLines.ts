/** 모바일 화면의 폭에 맞춰 문단의 줄을 뜻이 끊기는 곳에서 바꾼다. 직접 바꾼 줄은 건드리지 않는다 */
import type { Editor } from '@tiptap/core'
import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { MOBILE_LINE } from './config'
import { isTied } from './phrases'

const breaksIn = (doc: Node) => {
  const found: number[] = []
  doc.descendants((node, pos) => {
    if (node.type.name === 'hardBreak' && node.attrs.auto) found.push(pos)
  })
  return found
}
export const hasMobileLines = (doc: Node) => breaksIn(doc).length > 0

/** 문장의 끝. '1.' 같은 차례는 아니다 */
const isEnd = (word: string) => /[.?!]["”’)]*$/.test(word) && !/^\d+\.$/.test(word)
/** 쉼표나 이어 주는 말 뒤는 끊기에 좋다 */
const isPause = (word: string) => /(,|고|며|면|서|데|만|는|은)$/.test(word)
const PAUSE_BONUS = 0.08
/** 붙여 둘 말 사이에서 끊는 것은 줄이 짧아지는 것보다 나쁘다 */
const TIED_COST = 1

/** 남는 폭이 고르고 끊기 좋은 곳에서 끝나게 나눈 줄마다의 첫 낱말 */
function startsOf(words: string[], widths: number[], space: number, room: number) {
  const best = [{ cost: 0, from: 0 }]
  for (let end = 1; end <= words.length; end++) {
    const last = words[end - 1]
    const breaking =
      end === words.length ? 0 : (isTied(last, words[end]) ? TIED_COST : 0) - (isPause(last) ? PAUSE_BONUS : 0)
    let width = -space
    best[end] = { cost: Infinity, from: end - 1 }
    for (let from = end - 1; from >= 0; from--) {
      width += widths[from] + space
      if (width > room && from < end - 1) break
      const slack = Math.max(0, (room - width) / room)
      const cost = best[from].cost + slack ** 2 + breaking
      if (cost < best[end].cost) best[end] = { cost, from }
    }
  }
  const starts: number[] = []
  for (let at = words.length; at > 0; at = best[at].from) starts.unshift(best[at].from)
  return starts
}
/** 줄을 바꿀 글자의 자리들. room은 한 줄에 들어가는 글자의 폭(em) */
function cutsIn(text: string, room: number, measure: (text: string) => number) {
  const cuts: number[] = []
  const space = measure(' ')
  let sentence: { word: string; at: number }[] = []
  const flush = () => {
    const words = sentence.map(({ word }) => word)
    for (const start of startsOf(words, words.map(measure), space, room)) cuts.push(sentence[start].at)
    sentence = []
  }
  for (const { 0: word, index } of text.matchAll(/\S+/g)) {
    // 직접 바꾼 줄에서는 새로 시작한다
    if (sentence.length && text.slice(sentence.at(-1)!.at, index).includes('\n')) flush()
    sentence.push({ word, at: index })
    if (isEnd(word)) flush()
  }
  flush()
  return cuts.filter(at => at > 0 && text[at - 1] === ' ')
}
const EM = 100
/** 굵은 글자로 재어, 강조한 글이 있어도 줄이 넘치지 않게 한다 */
function measurer(family: string) {
  const pen = document.createElement('canvas').getContext('2d')!
  pen.font = `700 ${EM}px ${family}`
  return (text: string) => pen.measureText(text).width / EM
}
/** 이 문단의 한 줄에 들어가는 글자의 폭. 목록은 들여 쓴 만큼 좁다 */
function roomOf(at: ResolvedPos) {
  if (at.parent.type.name === 'blockquote') return MOBILE_LINE.quote
  const lists = Array.from({ length: at.depth }, (_, i) => at.node(i + 1)).filter(n => n.type.name.endsWith('List'))
  return MOBILE_LINE.paragraph - lists.length * MOBILE_LINE.indent
}
/** 켜져 있으면 넣었던 줄 바꿈을 걷어 낸다 */
export function toggleMobileLines({ state, view }: Editor) {
  const { doc, tr, schema } = state
  const old = breaksIn(doc)
  if (old.length) {
    for (const pos of old.toReversed()) tr.delete(pos, pos + 1)
    return view.dispatch(tr)
  }
  const measure = measurer(getComputedStyle(view.dom).fontFamily)
  const cuts: number[] = []
  doc.descendants((node, pos) => {
    if (node.type.name !== 'paragraph') return node.type.name !== 'table'
    const text = node.textBetween(0, node.content.size, undefined, '\n')
    cuts.push(...cutsIn(text, roomOf(doc.resolve(pos)), measure).map(at => pos + 1 + at))
  })
  for (const pos of cuts.toReversed()) tr.insert(pos, schema.nodes.hardBreak.create({ auto: true }))
  view.dispatch(tr)
}
