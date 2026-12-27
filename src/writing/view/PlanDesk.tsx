/** 가운데에 펼친 구성안. 고친 뒤 이 구성으로 초안을 쓴다 */
import type { ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { useOpenWork } from '../../library/open'
import { editBrief } from '../../library/store'
import type { Plan, PlanSection } from '../types'
import type { Writer } from '../useWriter'
import { TextBox } from '../../editor/view/TextBox'

const NEW_SECTION: PlanSection = { group: '', heading: '', gist: '' }

interface PlanDeskProps {
  index: number
  writer: Writer
  close: () => void
}
export function PlanDesk({ index, writer, close }: PlanDeskProps) {
  const { id, brief } = useOpenWork()
  const plan = brief!.plans[index]
  const set = (patch: Partial<Plan>) =>
    editBrief(id, { plans: brief!.plans.toSpliced(index, 1, { ...plan, ...patch }) })
  const setSection = (at: number, patch: Partial<PlanSection>) =>
    set({ sections: plan.sections.toSpliced(at, 1, { ...plan.sections[at], ...patch }) })
  const write = async () => {
    if (await writer.writeDraft(plan)) close()
  }
  return (
    <main className="desk">
      <div className="format past">
        <b>{plan.angle}</b>
        <button className="btn" onClick={close}>
          닫기
        </button>
        <button className="btn" onClick={write}>
          이 구성으로 쓰기
        </button>
      </div>
      <div className="scroll">
        <div className="paper plan">
          <div className="plan-title">
            <TextBox label="제목" value={plan.title} set={title => set({ title })} />
          </div>
          <Row name="도입">
            <TextBox label="여는 방식" value={plan.opening} set={opening => set({ opening })} />
          </Row>
          {plan.sections.map((section, i) => (
            <Row key={i} name={String(i + 1)}>
              {section.group && (
                <div className="plan-group">
                  <TextBox label="묶음" value={section.group} set={group => setSection(i, { group })} />
                </div>
              )}
              <div className="plan-heading">
                <TextBox label="소제목" value={section.heading} set={heading => setSection(i, { heading })} />
              </div>
              <TextBox label="내용" value={section.gist} set={gist => setSection(i, { gist })} />
              <IconButton
                label="단락 빼기"
                disabled={plan.sections.length < 2}
                onClick={() => set({ sections: plan.sections.toSpliced(i, 1) })}
              >
                <X size={15} />
              </IconButton>
            </Row>
          ))}
          <Row name="">
            <IconButton label="단락 더하기" onClick={() => set({ sections: [...plan.sections, NEW_SECTION] })}>
              <Plus size={16} />
            </IconButton>
          </Row>
          <Row name="맺음">
            <TextBox label="맺음" value={plan.closing} set={closing => set({ closing })} />
          </Row>
        </div>
      </div>
    </main>
  )
}
const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="plan-row">
    <span>{name}</span>
    <div>{children}</div>
  </div>
)
