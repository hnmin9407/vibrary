import { commit, finishEdit, snapshot, toast } from '../editor/store'
import { loadHeld } from '../editor/fonts'
import { openDoc, saveWork, type Version } from './store'

/** 버전의 모습으로 돌아간다. 지금 모습을 먼저 버전으로 남긴다 */
export async function restore({ workId, doc }: Version<'doc'>) {
  finishEdit()
  try {
    await loadHeld()
    const past = await openDoc(doc)
    await saveWork(workId, 'doc', snapshot())
    await saveWork(workId, 'doc', past, { keep: true })
    commit(past, { cur: past.slides[0].id, sel: [] })
  } catch {
    toast('불러오지 못함')
  }
}
