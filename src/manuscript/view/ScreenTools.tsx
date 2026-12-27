/** 원고를 PC와 모바일의 폭으로 보고, 모바일에 맞춰 줄을 바꾼다 */
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { Monitor, Smartphone, WrapText } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { hasMobileLines, toggleMobileLines } from '../mobileLines'

export type Screen = 'pc' | 'mobile'
const SCREENS = [
  { value: 'pc', name: 'PC 화면', Icon: Monitor },
  { value: 'mobile', name: '모바일 화면', Icon: Smartphone }
] as const

interface ScreenToolsProps {
  editor: Editor
  screen: Screen
  setScreen: (screen: Screen) => void
}
export function ScreenTools({ editor, screen, setScreen }: ScreenToolsProps) {
  const broken = useEditorState({ editor, selector: ({ editor }) => hasMobileLines(editor.state.doc) })
  return (
    <>
      {SCREENS.map(({ value, name, Icon }) => (
        <IconButton key={value} label={name} on={value === screen} onClick={() => setScreen(value)}>
          <Icon size={17} />
        </IconButton>
      ))}
      <IconButton label="모바일 줄바꿈" on={broken} onClick={() => toggleMobileLines(editor)}>
        <WrapText size={17} />
      </IconButton>
    </>
  )
}
