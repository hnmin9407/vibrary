import {
  ALargeSmall,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  LetterSpacing,
  LineHeight,
  RemoveFormatting,
  Underline
} from 'lucide-react'
import { RANGE, WEIGHT_BOLD, WEIGHT_NORMAL } from '../../config'
import type { Align, TextEl } from '../../model/types'
import { FONT_NAMES } from '../../model/theme'
import { useLiveText } from '../../richtext'
import {
  applyStyle,
  clearStyle,
  currentFormat,
  fontReady,
  isPlain,
  resetTexts,
  setAlign,
  setSpacing,
  stopWrapping,
  type TextChange
} from '../../textStyle'
import { FontSelect } from '../FontSelect'
import { SelectField } from '../SelectField'
import { ColorField } from '../color/ColorField'
import { HIGHLIGHT_COLORS } from '../color/swatches'
import { Choice, IconButton, Idle, type Option } from '../fields'
import { ResetValue } from '../resets'
import { Section } from '../Section'
import { PresetField } from '../inputs'
import { useWeights } from './useWeights'

const ALIGNS: Option<Align>[] = [
  { value: 'left', name: '왼쪽 정렬', Icon: AlignLeft },
  { value: 'center', name: '가운데 정렬', Icon: AlignCenter },
  { value: 'right', name: '오른쪽 정렬', Icon: AlignRight }
]

export function TextPanel({ els }: { els: TextEl[] }) {
  useLiveText()
  const [first] = els
  const format = currentFormat(els)
  const { drawn, options, canBold, bold } = useWeights(format)
  const back = resetTexts(els)
  const apply = (change: TextChange, key?: string) => applyStyle(els, change, key)
  return (
    <>
      <Section title="글꼴">
        <FontSelect
          label="글꼴"
          value={format.ff}
          shared={FONT_NAMES}
          set={ff => apply({ ff })}
          reset={back.style('ff')}
          ready={ff => fontReady(els, ff)}
        />
        <ResetValue reset={back.style('ul')} />
        <div className="grid2">
          <Idle when={options.length === 1}>
            <SelectField
              label="굵기"
              value={drawn}
              mixed="여러 굵기"
              groups={[{ options }]}
              set={fw => apply({ fw })}
              reset={back.style('fw')}
              ready={() => fontReady(els, format.ff)}
              live
            />
          </Idle>
          <PresetField
            label="크기"
            Icon={ALargeSmall}
            {...RANGE.fontSize}
            value={format.fs === 'mixed' ? null : format.fs}
            set={fs => apply({ fs }, 'fs')}
            reset={back.style('fs')}
          />
          <PresetField
            label="줄 간격"
            Icon={LineHeight}
            {...RANGE.lineHeight}
            value={first.lh}
            set={lh => setSpacing(els, { lh }, 'lh')}
            reset={back.lh}
          />
          <PresetField
            label="글자 간격"
            Icon={LetterSpacing}
            {...RANGE.letterSpacing}
            value={first.ls}
            set={ls => setSpacing(els, { ls }, 'ls')}
            reset={back.ls}
          />
          <Choice
            label="정렬"
            value={first.align}
            options={ALIGNS}
            set={align => setAlign(els, () => align)}
            reset={back.align}
          />
          <div className="seg">
            <IconButton
              label="굵게"
              on={bold}
              disabled={!canBold}
              onClick={() => apply({ fw: bold ? WEIGHT_NORMAL : WEIGHT_BOLD })}
            >
              <Bold size={16} />
            </IconButton>
            <IconButton label="밑줄" on={format.ul} onClick={() => apply({ ul: !format.ul })}>
              <Underline size={16} />
            </IconButton>
            <IconButton label="부분 꾸밈 지우기" disabled={isPlain(els)} onClick={() => clearStyle(els)}>
              <RemoveFormatting size={16} />
            </IconButton>
          </div>
        </div>
        {els.length === 1 && !first.hug && !first.locked && (
          <button className="btn" onClick={() => stopWrapping(first.id)}>
            자동 줄바꿈 끄기
          </button>
        )}
      </Section>
      <Section title="색">
        <ColorField
          label="글자색"
          value={format.color}
          set={color => color && apply({ color }, 'color')}
          reset={back.style('color')}
        />
        <ColorField
          label="형광펜"
          groups={HIGHLIGHT_COLORS}
          value={format.hl}
          none="없음"
          set={hl => apply({ hl }, 'hl')}
          reset={back.style('hl')}
        />
      </Section>
    </>
  )
}
