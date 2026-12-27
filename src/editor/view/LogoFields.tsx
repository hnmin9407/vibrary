import { useContext } from 'react'
import { ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowUp, ArrowUpLeft, ArrowUpRight } from 'lucide-react'
import { RANGE } from '../config'
import { LOGO_TONES, type LogoFlow, type LogoPlace, type LogoStyle } from '../model/theme'
import { useEditor, useSlide } from '../store'
import { logoStyles, resetTo, setLogoStyle } from '../actions'
import { Choice, type Option } from './fields'
import { Slider } from './inputs'
import { ScopeContext } from './useDesign'

const PLACES: Option<LogoPlace>[] = [
  { value: 'topLeft', name: '왼쪽 위', Icon: ArrowUpLeft },
  { value: 'top', name: '가운데 위', Icon: ArrowUp },
  { value: 'topRight', name: '오른쪽 위', Icon: ArrowUpRight },
  { value: 'bottomLeft', name: '왼쪽 아래', Icon: ArrowDownLeft },
  { value: 'bottom', name: '가운데 아래', Icon: ArrowDown },
  { value: 'bottomRight', name: '오른쪽 아래', Icon: ArrowDownRight }
]
const FLOWS: Option<LogoFlow>[] = [
  { value: 'room', name: '자리 비우기' },
  { value: 'over', name: '위에 얹기' }
]

export function LogoFields() {
  const scope = useContext(ScopeContext)
  const doc = useEditor(s => s.doc)
  const { value, base } = logoStyles(doc, useSlide(), scope)
  const field = <K extends keyof LogoStyle>(name: K, key?: string) => {
    const change = (v: LogoStyle[K]) => setLogoStyle({ [name]: v }, scope, key)
    return { value: value[name], set: change, reset: resetTo(value[name], base[name], change) }
  }
  return (
    <>
      <Slider label="크기" {...RANGE.logoScale} {...field('scale', 'logoScale')} />
      <Slider label="투명도" {...RANGE.opacity} {...field('opacity', 'logoOpacity')} />
      <Choice label="배치" options={FLOWS} {...field('flow')} />
      <Choice label="위치" options={PLACES} {...field('place')} />
      <Choice label="색" options={LOGO_TONES} {...field('tone')} />
    </>
  )
}
