import { History, Layers, Palette, Plus, Replace } from 'lucide-react'
import { useEditor, type Pane } from '../../store'
import { togglePane } from '../../actions'
import { RailMenu, type RailItem } from '../RailMenu'

const MENUS: RailItem<Pane>[] = [
  { name: '추가', Icon: Plus, panes: ['elements', 'slides'] },
  { name: '공통', Icon: Palette, panes: ['common'] },
  { name: '레이어', Icon: Layers, panes: ['layers'] },
  { name: '바꾸기', Icon: Replace, panes: ['replace'] },
  { name: '버전', Icon: History, panes: ['versions'] }
]
export const Rail = () => <RailMenu items={MENUS} pane={useEditor(s => s.pane)} open={togglePane} />
