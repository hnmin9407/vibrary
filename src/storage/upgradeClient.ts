/** 예전에 저장한 거래처를 지금 형식으로 바꾼다 */
import type { Writing } from '../writing/types'
import type { Client, ClinicPhoto } from './records'

/** 원고 하단이 링크 카드, 지도, 의료법 준수 이미지뿐이던 때 */
interface OldWriting extends Omit<Writing, 'endings'> {
  endings: { link: boolean; map: boolean; legal: boolean }
  linkUrl: string
  mapUrl: string
}
type OldClient = Omit<Client, 'writing'> & { writing?: Writing | OldWriting; legal?: ClinicPhoto[] }

function upgradeWriting(writing: Writing | OldWriting): Writing {
  if (!('linkUrl' in writing)) return writing
  const { endings, linkUrl, mapUrl, ...rest } = writing
  return {
    ...rest,
    endings: {
      homepage: { on: endings.link, link: linkUrl },
      map: { on: endings.map, link: mapUrl },
      legal: { on: endings.legal, link: '' }
    } as Writing['endings']
  }
}
export function upgradeClient({ legal, writing, ...client }: OldClient): Client {
  return {
    ...client,
    ...(writing && { writing: upgradeWriting(writing) }),
    ...(legal && { banners: { legal, ...client.banners } })
  }
}
