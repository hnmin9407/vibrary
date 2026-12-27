/** 보관함의 단축키. 한글 입력 상태에서도 같도록 글쇠 자리(code)로 찾는다 */
import { useEffect, useRef } from 'react'
import { isTyping } from '../../editor/typing'

type Keys = Record<'KeyA' | 'KeyC' | 'KeyV' | 'Escape', () => void>

export function useShelfKeys(keys: Keys, off: boolean) {
  const latest = useRef(keys)
  useEffect(() => {
    latest.current = keys
  })
  useEffect(() => {
    if (off) return
    const onKey = (e: KeyboardEvent) => {
      const run = (latest.current as Partial<Record<string, () => void>>)[e.code]
      if (!run || e.repeat || e.shiftKey || e.altKey || isTyping(e.target)) return
      if (e.ctrlKey !== (e.code !== 'Escape')) return
      e.preventDefault()
      run()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [off])
}
