/** 글을 불러오고, 바뀔 때마다 저장한다. 불러오는 중인지와 실패한 일만 알린다 */
import { useEffect, useState } from 'react'
import { AUTOSAVE_MS } from './editor/config'

const PROBLEM = { save: '저장하지 못함', load: '불러오지 못함' }

/** 저장된 곳 */
export interface Source<T> {
  read: () => Promise<T>
  write: (value: T) => Promise<void>
}
/** 고치는 곳. 바뀌지 않았으면 snapshot은 같은 값을 돌려준다 */
export interface Holder<T> {
  load: (value: T) => void
  snapshot: () => T
  subscribe: (listener: () => void) => () => void
}
/** 다른 글을 열 때는 화면을 새로 만들어, 처음 받은 것만 쓴다 */
export function useAutosave<T>(givenSource: Source<T>, givenHolder: Holder<T>) {
  const [source] = useState(givenSource)
  const [{ load, snapshot, subscribe }] = useState(givenHolder)
  const [loading, setLoading] = useState(true)
  const [problem, setProblem] = useState<string | null>(null)
  useEffect(() => {
    /** 마지막으로 저장한 글. 저장하지 못했으면 null */
    let saved: T | null = null
    let opened = false
    let timer = 0
    let closed = false
    let unsubscribe = () => {}

    const save = async () => {
      clearTimeout(timer)
      timer = 0
      const doc = snapshot()
      if (!opened || doc === saved) return
      saved = doc
      try {
        await source.write(doc)
        setProblem(null)
      } catch {
        saved = null
        setProblem(PROBLEM.save)
      }
    }
    const schedule = () => {
      if (timer || snapshot() === saved) return
      timer = window.setTimeout(save, AUTOSAVE_MS)
    }
    const saveOnLeave = () => {
      if (document.visibilityState === 'hidden') void save()
    }
    const start = async () => {
      try {
        const doc = await source.read()
        if (closed) return
        load(doc)
      } catch {
        if (!closed) setProblem(PROBLEM.load)
        return
      }
      saved = snapshot()
      opened = true
      setLoading(false)
      unsubscribe = subscribe(schedule)
      document.addEventListener('visibilitychange', saveOnLeave)
      // 다른 탭이나 보관함으로 옮기면 바로 저장한다
      window.addEventListener('hashchange', save)
    }
    void start()
    return () => {
      closed = true
      unsubscribe()
      document.removeEventListener('visibilitychange', saveOnLeave)
      window.removeEventListener('hashchange', save)
      void save()
    }
  }, [source, load, snapshot, subscribe])
  return { loading, problem }
}
