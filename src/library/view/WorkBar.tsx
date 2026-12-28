/** 편집 창의 위쪽: 원고와 이미지 탭, 거래처와 제목, 닫기 */
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Choice, IconButton, type Option } from '../../editor/view/fields'
import { DraftInput } from '../../editor/view/inputs'
import { TopBar } from '../../editor/view/TopBar'
import { useOpenClient, useOpenWork } from '../open'
import { goLibrary, switchPart } from '../place'
import { renameWork, titleOf, type Part, type Work } from '../store'

const PARTS: Option<Part>[] = [
  { value: 'manuscript', name: '원고' },
  { value: 'doc', name: '이미지' }
]
interface WorkBarProps {
  part: Part
  /** 아직 저장하지 않은 지금의 글 */
  current: Partial<Pick<Work, Part>>
  problem: string | null
  children: ReactNode
}
export function WorkBar({ part, current, problem, children }: WorkBarProps) {
  const work = useOpenWork()
  const client = useOpenClient()
  return (
    <TopBar
      problem={problem}
      start={
        <>
          <Choice label="작업" value={part} options={PARTS} set={to => switchPart(work.id, to)} reset={null} />
          <div className="here">
            <span>{client.name}</span>
            <DraftInput
              label="제목"
              value={titleOf({ ...work, ...current })}
              apply={text => renameWork(work.id, text)}
            />
          </div>
        </>
      }
    >
      {children}
      <IconButton label="작업 닫기" onClick={goLibrary}>
        <X size={18} />
      </IconButton>
    </TopBar>
  )
}
