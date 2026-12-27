import { useEffect, useLayoutEffect, useRef } from 'react'

/** 바깥을 누르거나, Esc를 누르거나, 다른 창으로 가면 닫힌다. 초점이 안에 있었으면 열기 전의 자리로 돌려준다 */
export function usePopup<T extends HTMLElement>(open: boolean, close: () => void) {
  const box = useRef<T>(null)
  const latest = useRef(close)
  const opener = useRef<Element>(null)
  useEffect(() => {
    latest.current = close
  })
  // 창이 초점을 가져가기 전에 기억한다
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement
  }, [open])
  useEffect(() => {
    if (!open) return
    let focused = document.activeElement
    const onFocus = (e: FocusEvent) => (focused = e.target as Element)
    const giveBack = () => {
      if (!focused || focused.isConnected) return
      const from = opener.current
      const home = from?.isConnected && from !== document.body ? from : box.current?.querySelector('[aria-expanded]')
      if (home instanceof HTMLElement) home.focus()
    }
    const onPointer = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) latest.current()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      latest.current()
    }
    const onBlur = () => latest.current()
    window.addEventListener('focusin', onFocus)
    window.addEventListener('blur', onBlur)
    window.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      giveBack()
      window.removeEventListener('focusin', onFocus)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  return box
}
