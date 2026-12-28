/** 지금 모습을 버전으로 남긴다. 버전은 이때만 생긴다 */
import { finishEdit, snapshot, toast } from '../editor/store'
import type { Parts } from '../storage/records'
import { useOpenWork } from './open'
import { saveWork, type Part } from './store'

export async function keepVersion<P extends Part>(id: string, part: P, value: Parts[P]) {
  try {
    await saveWork(id, part, value, { keep: true })
    toast('버전 저장됨')
  } catch {
    toast('저장하지 못함')
  }
}
export function useKeepSlides() {
  const { id } = useOpenWork()
  return () => {
    finishEdit()
    void keepVersion(id, 'doc', snapshot())
  }
}
