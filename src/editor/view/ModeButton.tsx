import { Moon, Sun } from 'lucide-react'
import { useScreenMode } from '../../screenMode'
import { IconButton } from './fields'

const ICON = { size: 20, strokeWidth: 1.7 }

export function ModeButton() {
  const [mode, setMode] = useScreenMode()
  const dark = mode === 'dark'
  return (
    <IconButton label={dark ? '밝은 화면' : '어두운 화면'} onClick={() => setMode(dark ? 'light' : 'dark')}>
      {dark ? <Sun {...ICON} /> : <Moon {...ICON} />}
    </IconButton>
  )
}
