/** 슬라이드에 넣을 요소들 */
import { Circle, Image, LayoutGrid, Minus, RectangleHorizontal, Square, Stamp, type LucideIcon } from 'lucide-react'
import { size } from '../../store'
import { newCards, newIcon, newLine, newShapes, newText, TEXT_PRESETS } from '../../model/presets'
import { insert, pickFile } from '../../actions'
import { IconGrid } from '../IconGrid'
import { Section } from '../Section'
import { InsertHead } from './InsertHead'
import { Tile } from './Tile'

/** 실제 크기 차이를 줄여 보인다 */
const previewSize = (fs: number) => 8 + fs / 4
const SHAPE_ICONS: Record<(typeof newShapes)[number]['preview'], LucideIcon> = {
  rect: Square,
  ellipse: Circle,
  frame: RectangleHorizontal
}

export const ElementsPanel = () => (
  <>
    <InsertHead />
    <div className="scroll">
      <Section title="글자">
        <div className="tiles four">
          {TEXT_PRESETS.map(p => (
            <Tile key={p.name} name={p.name} onClick={() => insert(newText(p))}>
              <b aria-hidden style={{ fontSize: previewSize(p.style.fs), fontWeight: p.style.fw }}>
                가
              </b>
            </Tile>
          ))}
        </div>
      </Section>
      <Section title="사진과 목록">
        <div className="tiles">
          <Tile name="사진" onClick={() => pickFile()}>
            <Image size={22} />
          </Tile>
          <Tile name="로고" onClick={() => pickFile({ logo: true })}>
            <Stamp size={22} />
          </Tile>
          <Tile name="카드 목록" onClick={() => insert(newCards(size()))}>
            <LayoutGrid size={22} />
          </Tile>
        </div>
      </Section>
      <Section title="도형">
        <div className="tiles four">
          {newShapes.map(p => {
            const Icon = SHAPE_ICONS[p.preview]
            return (
              <Tile key={p.name} name={p.name} onClick={() => insert(p.make(size()))}>
                <Icon size={24} fill={p.preview === 'frame' ? 'none' : 'currentColor'} />
              </Tile>
            )
          })}
          <Tile name="구분선" onClick={() => insert(newLine(size()))}>
            <Minus size={26} />
          </Tile>
        </div>
      </Section>
      <Section title="아이콘">
        <IconGrid pick={name => insert(newIcon(name, size()))} />
      </Section>
    </div>
  </>
)
