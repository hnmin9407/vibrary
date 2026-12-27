/** 거래처 설정에서 고쳤지만 아직 저장하지 않은 것 */
import { useEffect, useState } from 'react'
import { createDrafts } from '../drafts'
import { starterDoc } from '../editor/actions'
import { startTheme } from '../editor/model/theme'
import { DEFAULT_HOUSE, load, snapshot, subscribe, toast } from '../editor/store'
import { readImage } from '../storage/imageFile'
import { pickFiles } from '../storage/pickFiles'
import { uid } from '../editor/model/uid'
import { clientOf, saveClient, type Client, type ClinicPhoto } from './store'

/** 거래처에 올려 두는 이미지의 종류 */
export type Pile = 'photos' | 'legal'
const drafts = createDrafts<Pick<Client, 'name' | 'writing' | Pile | 'theme' | 'w' | 'h'>>()
export const { useDraft, edit: editDraft, drop: dropDraft } = drafts
export const saveDraft = (id: string) => drafts.save(id, draft => saveClient(id, draft))

const pileOf = (id: string, pile: Pile) => drafts.get(id)?.[pile] ?? clientOf(id)?.[pile] ?? []
/** 여러 장을 한꺼번에 고를 수 있다 */
export async function addPhotos(id: string, pile: Pile) {
  const files = await pickFiles({ accept: 'image/*', multiple: true })
  const read = await Promise.allSettled(files.map(readImage))
  const added = read.flatMap((r): ClinicPhoto[] => (r.status === 'fulfilled' ? [{ id: uid(), ...r.value }] : []))
  if (added.length < files.length) toast('읽을 수 없는 이미지')
  if (added.length) editDraft(id, { [pile]: [...pileOf(id, pile), ...added] })
}
export const dropPhoto = (id: string, pile: Pile, photo: string) =>
  editDraft(id, { [pile]: pileOf(id, pile).filter(p => p.id !== photo) })

/** 거래처의 디자인을 예시 슬라이드로 편집 상태에 올리고, 고치면 적어 둔다. 불러오는 중인지 알린다 */
export function useDesignDraft(client: Client) {
  const [{ id, theme, w, h }] = useState(client)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let closed = false
    let unsubscribe = () => {}
    const start = async () => {
      const doc = await starterDoc(startTheme(theme), { w, h })
      if (closed) return
      load(doc, DEFAULT_HOUSE)
      let last = snapshot()
      unsubscribe = subscribe(() => {
        const now = snapshot()
        if (now === last) return
        last = now
        editDraft(id, { theme: now.theme, w: now.w, h: now.h })
      })
      setLoading(false)
    }
    start().catch(() => toast('불러오지 못함'))
    return () => {
      closed = true
      unsubscribe()
    }
  }, [id, theme, w, h])
  return loading
}
