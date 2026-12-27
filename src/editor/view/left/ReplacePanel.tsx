/** 모든 슬라이드에서 찾아 바꾸기 */
import { countText } from '../../model/ops'
import { useEditor } from '../../store'
import { replaceAll } from '../../actions'
import { ReplaceForm } from '../ReplaceForm'

export function ReplacePanel() {
  const slides = useEditor(s => s.doc.slides)
  return <ReplaceForm count={find => countText(slides, find)} replace={replaceAll} />
}
