import { useEffect, useEffectEvent, useState } from 'react'
import { visit } from './actions'
import { ZOOM } from './config'
import { themeVars } from './model/theme'
import { useEditor, useTheme } from './store'
import { useKeepSlides } from '../library/keep'
import { useOpenClient } from '../library/open'
import { useSaveKey } from '../useSaveKey'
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
  /** 보일 슬라이드나, 그것으로 만들 병원 이미지의 id */
  target?: string
}
export function Editor({ source, active, target }: EditorProps) {
  useKeys(active)
  useSaveKey(active, useKeepSlides())
  const { loading, problem } = useDocAutosave(source)
  const { photos = [] } = useOpenClient()
  const show = useEffectEvent((id: string) => visit(id, photos))
  useEffect(() => {
    if (active && !loading && target) show(target)
  }, [active, loading, target])
  const theme = useTheme()
  const props = useEditor(s => s.props)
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
      {props && <Inspector />}
    </div>
  )
}
