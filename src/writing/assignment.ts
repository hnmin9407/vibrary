/** 열린 작업에서 글을 부탁할 때 넘길 것들을 모은다 */
import { clientOf, library, titleOf, workOf, type Client } from '../library/store'
import type { Theme } from '../editor/model/theme'
import { ENDINGS } from '../manuscript/endings'
import { wornBy } from '../manuscript/places'
import { NEW_BRIEF, NEW_WRITING, RECENT_WORKS } from './config'
import type { Assignment } from './prompts'
import type { Brief, Extras, Writing } from './types'

/** 저장된 뒤에 생긴 항목은 처음 값으로 채운다 */
export const writingOf = ({ writing }: Client): Writing => ({
  ...NEW_WRITING,
  ...writing,
  extras: { ...NEW_WRITING.extras, ...writing?.extras },
  endings: { ...NEW_WRITING.endings, ...writing?.endings }
})

/** 유튜브는 채널이 있는 거래처에서만 넣는다 */
export function extrasOf(client: Client, { extras }: Brief): Extras {
  const usual = writingOf(client).extras
  return { ...usual, ...extras, youtube: usual.youtube && (extras.youtube ?? true) }
}
/** 글마다 다른 이미지가 들어가게, 같은 거래처의 다른 글에 덜 쓴 것부터 */
function freshPhotos({ id, photos = [] }: Client, workId: string) {
  const used = library()
    .works.filter(w => w.clientId === id && w.id !== workId)
    .flatMap(w => (w.manuscript?.content ?? []).map(({ attrs }) => attrs?.photo as string | undefined))
  const uses = (photo: string) => used.filter(u => u === photo).length
  return photos.map(p => p.id).toSorted((a, b) => uses(a) - uses(b))
}
export function assignmentOf(workId: string): Assignment {
  const work = workOf(workId)!
  const client = clientOf(work.clientId)!
  const brief = work.brief ?? NEW_BRIEF
  const recent = library()
    .works.filter(w => w.clientId === client.id && w.id !== workId && w.manuscript)
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, RECENT_WORKS)
    .map(w => ({ title: titleOf(w), opening: w.brief?.used?.opening ?? '' }))
  return {
    clinic: client.name,
    writing: writingOf(client),
    brief,
    extras: extrasOf(client, brief),
    slides: work.doc.slides.filter(s => !s.kind).length,
    photos: freshPhotos(client, workId),
    banners: client.banners ?? {},
    recent
  }
}

/** 거래처의 원고 하단에 켜 둔 이미지들 */
export function endingPictures(client: Client, theme: Theme) {
  const { endings, order } = writingOf(client)
  return order
    .filter(id => endings[id].on)
    .flatMap(id =>
      (client.banners?.[id] ?? []).map(photo => ({ name: ENDINGS[id].name, src: wornBy(photo, theme).src }))
    )
}
