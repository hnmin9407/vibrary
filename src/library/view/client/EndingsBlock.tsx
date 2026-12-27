/** 원고 맨 아래에 붙일 것 */
import { Hospital, House, ImagePlus, MapPin, MessageCircle, Phone, ShieldCheck, type LucideIcon } from 'lucide-react'
import { TextBox } from '../../../editor/view/TextBox'
import { ENDING_LIST, type EndingId } from '../../../manuscript/endings'
import type { Ending } from '../../../writing/types'
import { editBanners } from '../../draft'
import type { Client } from '../../store'
import { ClinicPhotos } from './ClinicPhotos'
import { ToggleRow } from './fieldRows'
import { useWriting } from './useWriting'

const HEADS: Record<EndingId, { Icon: LucideIcon; note: string }> = {
  intro: { Icon: Hospital, note: '병원을 소개하는 이미지입니다.' },
  homepage: { Icon: House, note: '홈페이지로 이어지는 배너 이미지와 주소입니다.' },
  kakao: { Icon: MessageCircle, note: '카카오 상담으로 이어지는 배너 이미지와 주소입니다.' },
  phone: { Icon: Phone, note: '문의 전화를 알리는 배너 이미지와 전화번호입니다.' },
  extra: { Icon: ImagePlus, note: '이벤트나 진료 안내처럼 더 넣을 이미지입니다.' },
  map: { Icon: MapPin, note: '지도로 넣을 네이버 플레이스의 주소입니다.' },
  legal: { Icon: ShieldCheck, note: '원고 맨 아래에 넣을 안내 이미지입니다.' }
}
export function EndingsBlock({ client }: { client: Client }) {
  const { writing, set } = useWriting(client)
  const { endings } = writing
  const edit = (id: EndingId, patch: Partial<Ending>) =>
    set({ endings: { ...endings, [id]: { ...endings[id], ...patch } } })
  return (
    <section>
      <h3>원고 하단</h3>
      {ENDING_LIST.map(({ id, name, link, pictured }) => (
        <ToggleRow key={id} {...HEADS[id]} label={name} value={endings[id].on} set={on => edit(id, { on })}>
          {link && (
            <TextBox
              named={pictured}
              label={link}
              value={endings[id].link}
              set={text => edit(id, { link: text.replace(/\s/g, '') })}
            />
          )}
          {pictured && (
            <ClinicPhotos
              label={name}
              photos={client.banners?.[id]}
              edit={change => editBanners(client.id, id, change)}
            />
          )}
        </ToggleRow>
      ))}
    </section>
  )
}
