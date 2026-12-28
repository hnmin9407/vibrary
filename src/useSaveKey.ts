/** Ctrl+S. 글을 쓰는 중에도 듣는다 */
import { useEffect, useEffectEvent } from 'react'

export function useSaveKey(active: boolean, save: () => void) {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== 'KeyS' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (!e.repeat) save()
  })
  useEffect(() => {
    if (!active) return
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])
}
