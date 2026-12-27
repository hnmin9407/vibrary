/** 무드마다 같은 내용의 예시 슬라이드를 보이고 고르게 한다 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { moodSample, resetTo, setTheme, themeReady } from '../../actions'
import type { Size } from '../../model/geometry'
import type { Theme } from '../../model/theme'
import { MOODS, type MoodId } from '../../model/theme/moods'
import { useEditor } from '../../store'
import { useReset } from '../resets'
import { Section } from '../Section'
import { SlideView } from '../slide/SlideView'
import { useDesign } from '../useDesign'
import { useWidth } from '../useWidth'

const IDS = Object.keys(MOODS) as MoodId[]

export function MoodPanel() {
  return (
    <Section title="무드">
      <MoodTiles />
    </Section>
  )
}
export function MoodTiles() {
  const { scope, theme, base } = useDesign()
  const w = useEditor(s => s.doc.w)
  const h = useEditor(s => s.doc.h)
  const size = useMemo(() => ({ w, h }), [w, h])
  const set = (mood: MoodId) => setTheme({ mood }, scope)
  useReset(resetTo(theme.mood, base.mood, set))
  return (
    <div className="tiles two" role="group" aria-label="무드">
      {IDS.map(mood => (
        <button
          key={mood}
          className="tile drawn"
          aria-label={MOODS[mood].name}
          aria-pressed={mood === theme.mood}
          onClick={() => set(mood)}
        >
          <MoodSample mood={mood} theme={theme} size={size} />
          {MOODS[mood].name}
        </button>
      ))}
    </div>
  )
}

interface MoodSampleProps {
  mood: MoodId
  theme: Theme
  size: Size
}
function MoodSample({ mood, theme, size }: MoodSampleProps) {
  const box = useRef<HTMLElement>(null)
  const width = useWidth(box)
  /** 글자 크기를 재려면 글꼴이 먼저 있어야 한다 */
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    void Promise.resolve(themeReady({ mood })).then(() => {
      if (live) setReady(true)
    })
    return () => {
      live = false
    }
  }, [mood])
  const sample = useMemo(
    () => (ready ? moodSample({ ...theme, mood, logo: null }, size) : null),
    [ready, theme, mood, size]
  )
  return (
    <i ref={box} style={{ '--ratio': size.w / size.h } as CSSProperties}>
      {sample && <SlideView {...sample} {...size} scale={width / size.w} />}
    </i>
  )
}
