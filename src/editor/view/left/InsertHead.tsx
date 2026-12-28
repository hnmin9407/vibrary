/** 추가 화면의 제목과 탭 */
import { useEditor } from '../../store'
import { openPane } from '../../actions'
import { PaneHead } from '../fields'
import { Tabs } from '../Tabs'

const TABS: { value: 'elements' | 'slides'; name: string }[] = [
  { value: 'elements', name: '요소' },
  { value: 'slides', name: '슬라이드' }
]
export function InsertHead() {
  const pane = useEditor(s => s.pane)!
  return (
    <>
      <PaneHead title="추가" />
      <Tabs tabs={TABS} value={pane} set={openPane} />
    </>
  )
}
