/** 메뉴에서 고른 화면 */
import type { ComponentType } from 'react'
import { useEditor, type Pane } from '../../store'
import { CommonPanel } from './CommonPanel'
import { ElementsPanel } from './ElementsPanel'
import { AddSlidePanel, ChangeLayoutPanel } from './LayoutPanels'
import { Layers } from './Layers'
import { ReplacePanel } from './ReplacePanel'
import { VersionsPanel } from './VersionsPanel'

const PANES: Record<Pane, ComponentType> = {
  elements: ElementsPanel,
  slides: AddSlidePanel,
  layers: Layers,
  common: CommonPanel,
  replace: ReplacePanel,
  versions: VersionsPanel,
  layout: ChangeLayoutPanel
}
export function LeftPanel() {
  const pane = useEditor(s => s.pane)
  if (!pane) return null
  const Shown = PANES[pane]
  return (
    <aside className="left">
      <Shown />
    </aside>
  )
}
