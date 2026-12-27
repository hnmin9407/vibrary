import { useState } from 'react'
import { ZOOM } from './config'
import { themeVars } from './model/theme'
import { useTheme } from './store'
import { useDocAutosave, type DocSource } from './useDocAutosave'
import { useKeys } from './useKeys'
import { EditorBar } from './view/EditorBar'
import { Inspector } from './view/inspector/Inspector'
import { LeftPanel } from './view/left/LeftPanel'
import { Rail } from './view/left/Rail'
import { Stage } from './view/stage/Stage'
import { SlideStrip } from './view/stage/SlideStrip'

interface EditorProps {
  source: DocSource
  /** 뒤에 남겨 둔 동안에는 false */
  active: boolean
}
export function Editor({ source, active }: EditorProps) {
  useKeys(active)
  const { loading, problem } = useDocAutosave(source)
  const theme = useTheme()
  const [zoom, setZoom] = useState<number | null>(null)
  const [fit, setFit] = useState(ZOOM.fitMax)
  return (
    <div className="app editor" aria-busy={loading} inert={!active} style={themeVars(theme)}>
      <EditorBar problem={problem} scale={zoom ?? fit} zoom={zoom} setZoom={setZoom} />
      <Rail />
      <LeftPanel />
      <main className="work" inert={loading}>
        <Stage zoom={zoom} onFit={setFit} />
        <SlideStrip />
      </main>
      <Inspector />
    </div>
  )
}
