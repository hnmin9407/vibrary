import type { Doc } from './model/types'
import { refold } from './view/folds'
import { load, snapshot, subscribe, type House } from './store'
import { useAutosave, type Source } from '../useAutosave'

export interface DocSource extends Source<Doc> {
  /** 되돌리면 돌아갈 디자인 */
  house: House
}
export const useDocAutosave = (source: DocSource) =>
  useAutosave(source, {
    load: doc => {
      load(doc, source.house)
      refold()
    },
    snapshot,
    subscribe
  })
