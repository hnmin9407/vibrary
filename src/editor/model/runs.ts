/**
 * 글 = 꾸밈이 같은 글자끼리 이은 조각들의 목록. 겹겹이 싸인 꾸밈이 없어서
 * '이 범위의 글꼴은 무엇인가', '이 범위만 바꾼다', '전체를 바꾼다'가 모두 같은 규칙으로 계산된다.
 */
import { clamp, round } from './geometry'
import { cssFont, splitAlpha, withAlpha } from './theme'

export interface Style {
  ff?: string
  fw?: number
  color?: string
  /** 형광펜 */ hl?: string
  ul?: boolean
  it?: boolean
  /** 상자 글자 크기에 대한 배율 */ k?: number
}
export interface Run {
  t: string
  s: Style
}
const KEYS = ['ff', 'fw', 'color', 'hl', 'ul', 'it', 'k'] as const

const hex = (c: string): string | undefined => {
  c = c.trim()
  if (/^var\(--c-\w+\)$/.test(c)) return c
  c = c.toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(c)) return c
  if (/^#[0-9a-f]{3}$/.test(c)) return c.replace(/[0-9a-f]/g, '$&$&')
  const m = c.match(/^rgba?\(\s*(\d+)[, ]+(\d+)[, ]+(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/)
  return m && m[4] !== '0'
    ? '#' +
        m
          .slice(1, 4)
          .map(n => Number(n).toString(16).padStart(2, '0'))
          .join('')
    : undefined
}
const colorOf = (css: string) => {
  const { color, alpha } = splitAlpha(css)
  const base = hex(color)
  return base && withAlpha(base, alpha)
}
const same = (a: Style, b: Style) => KEYS.every(k => a[k] === b[k])
const tidy = (s: Style): Style =>
  Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined && v !== false && v !== 1)) as Style
const join = (rs: Run[]): Run[] =>
  rs.reduce<Run[]>((o, r) => {
    if (!r.t) return o
    const l = o.at(-1),
      s = tidy(r.s)
    if (l && same(l.s, s)) l.t += r.t
    else o.push({ t: r.t, s })
    return o
  }, [])

/** 저장된 글이나 편집 칸의 내용을 조각으로 읽는다. 허용한 꾸밈만 남는다 */
export function parse(html: string): Run[] {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html'),
    out: Run[] = []
  const walk = (p: Node, s: Style) =>
    p.childNodes.forEach(n => {
      if (n.nodeType === 3) return void out.push({ t: n.textContent!.replace(/\u00a0/g, ' ').replace(/\r/g, ''), s })
      if (n.nodeType !== 1) return
      const e = n as HTMLElement,
        tag = e.tagName
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(tag)) return
      if (tag === 'BR') return void out.push({ t: '\n', s })
      if (/^(DIV|P|LI)$/.test(tag) && out.length) out.push({ t: '\n', s })
      const c = e.style,
        x: Style = { ...s }
      if (tag === 'B' || tag === 'STRONG') x.fw = 700
      if (tag === 'I' || tag === 'EM') x.it = true
      if (tag === 'U') x.ul = true
      if (c?.fontFamily) x.ff = c.fontFamily.split(',')[0].replace(/["']/g, '').trim()
      if (c?.fontWeight)
        x.fw = c.fontWeight === 'normal' ? 400 : /bold/.test(c.fontWeight) ? 700 : Number(c.fontWeight) || x.fw
      if (c?.color) x.color = colorOf(c.color) ?? x.color
      if (c?.backgroundColor) x.hl = colorOf(c.backgroundColor)
      if (/underline/.test(c?.textDecorationLine || c?.textDecoration || '')) x.ul = true
      if (c?.fontStyle) x.it = c.fontStyle === 'italic'
      if (/^[\d.]+em$/.test(c?.fontSize ?? '')) x.k = clamp(parseFloat(c.fontSize), 0.1, 10)
      walk(e, x)
    })
  walk(doc.body, {})
  return join(out)
}
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
export function toHtml(rs: Run[]): string {
  return join(rs)
    .map(({ t, s }) => {
      const css = [
        s.ff && `font-family: ${cssFont(s.ff)}`,
        s.fw && `font-weight: ${s.fw}`,
        s.color && `color: ${s.color}`,
        s.hl && `background-color: ${s.hl}`,
        s.ul && 'text-decoration: underline',
        s.it && 'font-style: italic',
        s.k && `font-size: ${s.k}em`
      ]
        .filter(Boolean)
        .join('; ')
      return css ? `<span style="${css}">${esc(t)}</span>` : esc(t)
    })
    .join('')
}
export const length = (rs: Run[]) => rs.reduce((n, r) => n + r.t.length, 0)
export const textOf = (rs: Run[]) => rs.map(r => r.t).join('')

/** [a, b) 범위의 조각. 범위를 주지 않으면 전체 */
export function slice(rs: Run[], a = 0, b = Infinity): Run[] {
  let at = 0
  return rs.flatMap(r => {
    const from = Math.max(0, a - at),
      to = Math.min(r.t.length, b - at)
    at += r.t.length
    return to > from ? [{ t: r.t.slice(from, to), s: r.s }] : []
  })
}
/** 범위에만 꾸밈을 준다. 값이 undefined면 그 꾸밈을 지운다 */
export const paint = (rs: Run[], p: Style, a = 0, b = Infinity): Run[] =>
  join([...slice(rs, 0, a), ...slice(rs, a, b).map(r => ({ t: r.t, s: { ...r.s, ...p } })), ...slice(rs, b)])

export interface Base {
  ff: string
  fw: number
  color: string
  fs: number
}
type Mixed<T> = T | 'mixed'
export interface Format {
  ff: Mixed<string>
  fw: Mixed<number>
  color: Mixed<string>
  fs: Mixed<number>
  hl: Mixed<string> | null
  ul: boolean
}
/** 고른 글자의 현재 꾸밈. 서로 다르면 'mixed' */
export function formatOf(parts: { runs: Run[]; base: Base }[]): Format {
  const all = parts.flatMap(({ runs, base }) => {
    const vis = runs.filter(r => r.t.trim())
    return (vis.length ? vis : [{ t: '', s: {} as Style }]).map(({ s }) => ({
      ff: s.ff ?? base.ff,
      fw: s.fw ?? base.fw,
      color: s.color ?? base.color,
      fs: round(base.fs * (s.k ?? 1)),
      hl: s.hl ?? null,
      ul: !!s.ul
    }))
  })
  const one = <K extends 'ff' | 'fw' | 'color' | 'fs' | 'hl'>(k: K) =>
    all.every(x => x[k] === all[0][k]) ? all[0][k] : 'mixed'
  return {
    ff: one('ff'),
    fw: one('fw'),
    color: one('color'),
    fs: one('fs'),
    hl: one('hl'),
    ul: all.every(x => x.ul)
  } as Format
}
