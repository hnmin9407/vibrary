/** 공통: 여러 메뉴가 함께 쓰는 병원 정보 */
import { Award, ClipboardList, Hospital, Star, Stethoscope, UserRound } from 'lucide-react'
import { DraftInput } from '../../../editor/view/inputs'
import { editDraft } from '../../draft'
import type { Client } from '../../store'
import { TagRow, TextRow } from './fieldRows'
import { LogoRow } from './LogoRow'
import { Row } from './Row'
import { useWriting } from './useWriting'

export function ClinicBlock({ client }: { client: Client }) {
  const { id, name } = client
  const { bind } = useWriting(client)
  const rename = (text: string) => {
    if (text.trim()) editDraft(id, { name: text.trim() })
  }
  return (
    <section>
      <Row Icon={Hospital} label="병원 이름" note="거래처 목록과 원고에 쓰는 이름입니다.">
        <div className="field boxed">
          <DraftInput label="병원 이름" value={name} apply={rename} />
        </div>
      </Row>
      <LogoRow />
      <TextRow
        Icon={Stethoscope}
        label="진료 과목"
        note="피부과, 정형외과처럼 병원의 진료 과목을 적습니다."
        {...bind('field')}
      />
      <TextRow Icon={UserRound} label="원장" note="원고에서 글쓴이가 되는 원장의 이름입니다." {...bind('doctor')} />
      <TagRow
        Icon={Star}
        label="주력 시술·수술"
        note="병원이 가장 알리고 싶은 시술과 수술입니다. 쉼표나 Enter로 하나씩 더합니다."
        {...bind('focus')}
      />
      <TagRow
        Icon={ClipboardList}
        label="전체 진료"
        note="병원에서 하는 진료를 모두 적습니다. 쉼표나 Enter로 하나씩 더합니다."
        {...bind('services')}
      />
      <TextRow
        Icon={Award}
        label="병원 강점"
        note="장비, 진료 방식, 사후 관리처럼 원고에서 알릴 병원의 강점을 적습니다."
        {...bind('strengths')}
      />
    </section>
  )
}
