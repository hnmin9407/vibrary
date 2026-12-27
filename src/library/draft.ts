/** 거래처 설정에서 고쳤지만 아직 저장하지 않은 것 */
import { useEffect, useState } from 'react'
import { createDrafts } from '../drafts'
import { starterDoc } from '../editor/actions'
import { startTheme } from '../editor/model/theme'
import { DEFAULT_HOUSE, load, snapshot, subscribe, toast } from '../editor/store'
import type { EndingId } from '../manuscript/endings'
import { readImage } from '../storage/imageFile'
import { pickFiles } from '../storage/pickFiles'
import { uid } from '../editor/model/uid'
import { clientOf, saveClient, type Client, type ClinicPhoto } from './store'

const drafts = createDrafts<Pick<Client, 'name' | 'writing' | 'photos' | 'banners' | 'theme' | 'w' | 'h'>>()
export const { useDraft, edit: editDraft, drop: dropDraft } = drafts
export const saveDraft = (id: string) => drafts.save(id, draft => saveClient(id, draft))

type Change = (list: ClinicPhoto[]) => ClinicPhoto[]
const latest = (id: string) => ({ ...clientOf(id), ...drafts.get(id) })
export const editPhotos = (id: string, change: Change) => editDraft(id, { photos: change(latest(id).photos ?? []) })
export function editBanners(id: string, ending: EndingId, change: Change) {
  const { banners } = latest(id)
  editDraft(id, { banners: { ...banners, [ending]: change(banners?.[ending] ?? []) } })
}
/** 올려 둘 이미지를 고른다 */
export async function pickPhotos({ multiple }: { multiple: boolean }) {
  const files = await pickFiles({ accept: 'image/*', multiple })
  const read = await Promise.allSettled(files.map(readImage))
  const added = read.flatMap((r): ClinicPhoto[] => (r.status === 'fulfilled' ? [{ id: uid(), ...r.value }] : []))
  if (added.length < files.length) toast('읽을 수 없는 이미지')
  return added
}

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
