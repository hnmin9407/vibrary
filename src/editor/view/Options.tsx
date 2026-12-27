/** 칸 아래에 열리는 고르는 목록 */
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { clamp } from '../model/geometry'
import { endTrial, tryOut } from '../store'
import { keepFocus } from './fields'
import { useLeaving } from './useLeaving'

interface OptionGroup<T> {
  name?: string
  /** fontFamily: 이름을 그릴 글꼴 */
  options: { value: T; name: string; fontFamily?: string }[]
}
export interface OptionsProps<T> {
  label: string
  value: T | 'mixed'
  groups: OptionGroup<T>[]
  set: (value: T) => void
  /** 가리킨 값을 슬라이드에 미리 보인다 */
  live?: boolean
  /** 미리 보이는 다른 방법. 주지 않으면 set의 결과를 보인다 */
  preview?: (value: T) => void
  /** 미리 보이기 전에 불러올 것 */
  ready?: (value: T) => Promise<unknown> | undefined
  close: () => void
}
/** 초점은 글 고치는 칸에 남겨 두고, 열려 있는 동안의 글쇠를 모두 받는다 */
export function Options<T extends string | number>(props: OptionsProps<T>) {
  const { label, value, groups, set, live, preview, ready, close } = props
  const all = groups.flatMap(g => g.options)
  // 미리 보는 동안 value가 바뀌므로 열었을 때의 값을 기억한다
  const [start] = useState(value)
  const startAt = all.findIndex(o => o.value === start)
  const [active, setActive] = useState(startAt)
  const list = useRef<HTMLDivElement>(null)
  useLeaving(list)
  const choose = (to: T) => {
    close()
    endTrial()
    if (to !== start) set(to)
  }
  const point = (index: number) => {
    if (index === active) return
    setActive(index)
    const to = all[index].value
    if (preview) preview(to)
    else if (live) tryOut(() => set(to), ready?.(to))
  }
  const leave = () => {
    setActive(startAt)
    endTrial()
  }
  const move = (to: number) => {
    const index = clamp(to, 0, all.length - 1)
    point(index)
    list.current!.querySelectorAll('[role=option]')[index].scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => endTrial, [])
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.key === 'ArrowDown') move(active + 1)
    else if (e.key === 'ArrowUp') move(active - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(all.length - 1)
    else if (e.key === 'Tab') close()
    else if ((e.key === 'Enter' || e.key === ' ') && all[active]) choose(all[active].value)
  })
  useEffect(() => {
    list.current!.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
    const listener = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', listener, true)
    return () => window.removeEventListener('keydown', listener, true)
  }, [])
  return (
    <div
      className="menu options"
      role="listbox"
      aria-label={label}
      ref={list}
      onMouseDown={keepFocus}
      onMouseLeave={leave}
    >
      {groups.map((group, i) => (
        <div key={i} role="group" aria-label={group.name}>
          {group.name && <h4>{group.name}</h4>}
          {group.options.map(o => {
            const index = all.indexOf(o)
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={o.value === start}
                data-on={o.value === start}
                data-active={index === active}
                data-value={o.value}
                className={o.fontFamily && 'sample'}
                style={{ fontFamily: o.fontFamily }}
                onMouseMove={() => point(index)}
                onClick={() => choose(o.value)}
              >
                {o.name}
                {o.value === start && <Check size={14} />}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
