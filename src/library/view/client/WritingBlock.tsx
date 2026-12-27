/** 원고를 쓸 때 지킬 것과 함께 넣을 것 */
import { Ban, Camera, CirclePlay, HeartPulse, Link, MessageSquareQuote, type LucideIcon } from 'lucide-react'
import type { Extras } from '../../../writing/types'
import { editPhotos } from '../../draft'
import type { Client } from '../../store'
import { ClinicPhotos } from './ClinicPhotos'
import { TextRow, ToggleRow } from './fieldRows'
import { useWriting } from './useWriting'

const EXTRAS: { name: keyof Extras; Icon: LucideIcon; label: string; note: string }[] = [
  {
    name: 'illustration',
    Icon: HeartPulse,
    label: '메디컬 삽화',
    note: '켜면 구조나 원리를 보여 주는 그림 자리를 원고에 넣습니다.'
  },
  { name: 'doctor', Icon: Camera, label: '병원 이미지', note: '원고 중간에 넣을 원장, 진료실, 시설 사진입니다.' },
  {
    name: 'youtube',
    Icon: CirclePlay,
    label: '유튜브 영상',
    note: '켜면 원고 중간에 영상을 권하는 글과 영상 자리를 넣습니다.'
  }
]
export function WritingBlock({ client }: { client: Client }) {
  const { writing, set, bind, bindLink } = useWriting(client)
  const { extras } = writing
  return (
    <section>
      <h3>원고</h3>
      <TextRow Icon={Ban} label="쓰지 않는 표현" note="원고에 나오면 안 되는 말을 적습니다." {...bind('avoid')} />
      <TextRow
        Icon={MessageSquareQuote}
        label="꼭 넣을 문구"
        note="원고마다 빠지지 않아야 하는 말을 적습니다."
        {...bind('include')}
      />
      {EXTRAS.map(({ name, ...row }) => (
        <ToggleRow key={name} {...row} value={extras[name]} set={on => set({ extras: { ...extras, [name]: on } })}>
          {name === 'doctor' && (
            <ClinicPhotos label="병원 이미지" photos={client.photos} edit={change => editPhotos(client.id, change)} />
          )}
        </ToggleRow>
      ))}
      {extras.youtube && (
        <TextRow
          Icon={Link}
          label="유튜브 채널 링크"
          note="원고를 만들 때 이 채널에서 글에 맞는 영상을 골라 넣습니다."
          {...bindLink('channel')}
        />
      )}
    </section>
  )
}
