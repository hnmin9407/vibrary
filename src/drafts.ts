/** 고쳤지만 아직 저장하지 않은 것. 다른 메뉴에 다녀와도 남아 있고, `저장`을 누를 때 한 번에 저장한다 */
import { useSyncExternalStore } from 'react'
import { toast } from './editor/store'

export function createDrafts<T extends object>() {
  const drafts = new Map<string, Partial<T>>()
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  const notify = () => {
    for (const listener of listeners) listener()
  }
  const drop = (id: string) => {
    drafts.delete(id)
    notify()
  }
  // 저장하지 않은 채로 창을 닫으면 브라우저가 한 번 더 묻는다
  window.addEventListener('beforeunload', e => {
    if (drafts.size) e.preventDefault()
  })
  return {
    /** 고친 것이 없으면 undefined */
    useDraft: (id: string) => useSyncExternalStore(subscribe, () => drafts.get(id)),
    edit(id: string, patch: Partial<T>) {
      drafts.set(id, { ...drafts.get(id), ...patch })
      notify()
    },
    drop,
    get: (id: string) => drafts.get(id),
    async save(id: string, write: (draft: Partial<T>) => Promise<void>) {
      const draft = drafts.get(id)
      try {
        await write(draft ?? {})
        // 저장하는 동안 더 고쳤으면 남겨 둔다
        if (drafts.get(id) === draft) drop(id)
        toast('저장함')
      } catch {
        toast('저장하지 못함')
      }
    }
  }
}
