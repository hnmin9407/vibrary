import type { CSSProperties } from 'react'
import { DEFAULT_FONT } from '../config'
import type { TextEl } from '../model/types'
import { cssFont } from '../model/theme'

const SHIFT = { left: undefined, center: 'translateX(-50%)', right: 'translateX(-100%)' }
export function textStyle(e: TextEl): CSSProperties {
  const wrap: CSSProperties = e.hug
    ? { width: 'max-content', whiteSpace: 'pre', transform: SHIFT[e.align] }
    : { width: e.w, whiteSpace: 'pre-wrap', wordBreak: 'keep-all', overflowWrap: 'anywhere' }
  return {
    ...wrap,
    fontFamily: `${cssFont(e.ff)}, '${DEFAULT_FONT}', sans-serif`,
    fontSize: e.fs,
    fontWeight: e.fw,
    color: e.color,
    textAlign: e.align,
    lineHeight: e.lh,
    letterSpacing: e.ls
  }
}
