import { commit, finishEdit, toast } from '../editor/store'
import { loadHeld } from '../editor/fonts'
import { openDoc, type Version } from './store'

/** 버전의 모습으로 돌아간다 */
export async function restore({ doc }: Version<'doc'>) {
  finishEdit()
  try {
    await loadHeld()
    const past = await openDoc(doc)
    commit(past, { cur: past.slides[0].id, sel: [] })
  } catch {
    toast('불러오지 못함')
  }
}
