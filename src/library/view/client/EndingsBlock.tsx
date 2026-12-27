/** 원고 맨 아래에 붙일 것 */
import { Link, MapPin, ShieldCheck } from 'lucide-react'
import { TextBox } from '../../../editor/view/TextBox'
import type { Endings } from '../../../writing/types'
import type { Client } from '../../store'
import { ClinicPhotos } from './ClinicPhotos'
import { ToggleRow } from './fieldRows'
import { useWriting } from './useWriting'

export function EndingsBlock({ client }: { client: Client }) {
  const { writing, set, bindLink } = useWriting(client)
  const { endings } = writing
  const toggle = (name: keyof Endings) => ({
    value: endings[name],
    set: (on: boolean) => set({ endings: { ...endings, [name]: on } })
  })
  return (
    <section>
      <h3>원고 하단</h3>
      <ToggleRow
        Icon={Link}
        label="병원 링크 카드"
        note="원고 아래에 넣을 병원 홈페이지의 주소입니다."
        {...toggle('link')}
      >
        <TextBox label="병원 링크 주소" {...bindLink('linkUrl')} />
      </ToggleRow>
      <ToggleRow
        Icon={MapPin}
        label="플레이스 지도"
        note="원고 아래에 넣을 네이버 플레이스의 주소입니다."
        {...toggle('map')}
      >
        <TextBox label="플레이스 주소" {...bindLink('mapUrl')} />
      </ToggleRow>
      <ToggleRow
        Icon={ShieldCheck}
        label="의료법 준수 이미지"
        note="원고 맨 아래에 넣을 안내 이미지입니다."
        {...toggle('legal')}
      >
        <ClinicPhotos label="의료법 준수 이미지" client={client} pile="legal" />
      </ToggleRow>
    </section>
  )
}
