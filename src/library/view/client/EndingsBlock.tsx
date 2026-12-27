/** 원고 맨 아래에 붙일 것 */
import { useRef } from 'react'
import { Hospital, House, ImagePlus, MapPin, MessageCircle, Phone, ShieldCheck, type LucideIcon } from 'lucide-react'
import { clamp } from '../../../editor/model/geometry'
import { mainsOf } from '../../../editor/model/theme'
import { useEditor } from '../../../editor/store'
import { TextBox } from '../../../editor/view/TextBox'
import { ENDINGS, type EndingId, type EndingKind } from '../../../manuscript/endings'
import type { Ending } from '../../../writing/types'
import { editBanners } from '../../draft'
import type { Client } from '../../store'
import { ClinicPhotos } from './ClinicPhotos'
import { ToggleRow } from './fieldRows'
import { Grip, useSortable } from './sortable'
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
  const { endings, order } = writing
  const list = useRef<HTMLDivElement>(null)
  const theme = useEditor(s => s.doc.theme)
  const move = (from: number, to: number) => {
    const next = order.toSpliced(from, 1).toSpliced(to, 0, order[from])
    set({ order: next })
  }
  useSortable(list, move)
  const edit = (id: EndingId, patch: Partial<Ending>) =>
    set({ endings: { ...endings, [id]: { ...endings[id], ...patch } } })
  return (
    <section>
      <h3>원고 하단</h3>
      <div className="sortable" ref={list}>
        {order.map((id, i) => {
          const { name, link, pictured }: EndingKind = ENDINGS[id]
          return (
            <ToggleRow
              key={id}
              {...HEADS[id]}
              label={name}
              value={endings[id].on}
              set={on => edit(id, { on })}
              grip={<Grip name={name} move={by => move(i, clamp(i + by, 0, order.length - 1))} />}
            >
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
                  mains={mainsOf(theme)}
                  edit={change => editBanners(client.id, id, change)}
                />
              )}
            </ToggleRow>
          )
        })}
      </div>
    </section>
  )
}
