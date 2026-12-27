/** 예전 형식으로 저장한 작업을 지금 형식으로 바꾼다 */
import type { Doc, El, Slide } from '../editor/model/types'
import { BLANK, LOGO_SLOT, logoStyleOf, type Env, type Layout } from '../editor/model/layout'
import { LINE_WIDTH } from '../editor/model/layout/builder'
import { bornAll } from '../editor/model/ops'
import { color, DEFAULT_THEME, type ColorName, type LogoPlace, type Theme } from '../editor/model/theme'
import { themeOf } from '../editor/model/theme/look'
import { MOODS, type Mood } from '../editor/model/theme/moods'

/** 레이아웃과 무드가 없던 때의 형식 */
interface DocV1 extends Omit<Doc, 'v' | 'theme' | 'slides'> {
  v: 1
  slides: Omit<Slide, 'layout' | 'spare'>[]
}
/** 포인트색이 따로 있고 지금은 없는 레이아웃을 쓰던 때의 형식 */
interface DocV2 extends Omit<Doc, 'v' | 'theme'> {
  v: 2
  theme: Theme & { point: string }
}
/** 레이아웃이 놓은 요소를 잠그지 않던 때의 형식 */
interface DocV3 extends Omit<Doc, 'v'> {
  v: 3
}
/** 처음 값을 적어 두지 않던 때의 형식 */
interface DocV4 extends Omit<Doc, 'v'> {
  v: 4
}
/** 로고가 바깥 여백 안에 있던 때의 형식 */
interface DocV5 extends Omit<Doc, 'v'> {
  v: 5
}
/** 설명과 항목의 글자가 더 크던 때의 형식 */
interface DocV6 extends Omit<Doc, 'v'> {
  v: 6
}
/** 로고가 모두 위에 있던 때의 형식 */
interface DocV7 extends Omit<Doc, 'v'> {
  v: 7
}
/** 여백이 더 넓던 때의 형식 */
interface DocV8 extends Omit<Doc, 'v'> {
  v: 8
}
/** `device`의 사진이 목록에 닿지 않던 때의 형식 */
interface DocV9 extends Omit<Doc, 'v'> {
  v: 9
}
/** 카드와 카드가 놓이는 바탕을 흰색, 연한 면과 같은 이름으로 부르던 때의 형식 */
interface DocV10 extends Omit<Doc, 'v'> {
  v: 10
}
/** 로고의 색을 적어 두지 않은 슬라이드가 있던 때의 형식 */
interface DocV11 extends Omit<Doc, 'v'> {
  v: 11
}
/** 목록의 위아래 선이 굵던 때의 형식 */
interface DocV12 extends Omit<Doc, 'v'> {
  v: 12
}
/** 사진을 덮는 색을 메인색으로 적던 때의 형식 */
interface DocV13 extends Omit<Doc, 'v'> {
  v: 13
}
export type SavedDoc =
  Doc | DocV13 | DocV12 | DocV11 | DocV10 | DocV9 | DocV8 | DocV7 | DocV6 | DocV5 | DocV4 | DocV3 | DocV1 | DocV2

/** 없어진 색 이름을 가장 가까운 지금 색으로 */
const renamed = (point: string): Record<string, string> => ({
  point,
  pointText: point,
  onPoint: color('white'),
  onDeep: color('white'),
  accentOnDeep: color('white'),
  lineOnDeep: color('sub'),
  pale: color('soft')
})
/** 없어진 레이아웃의 슬라이드는 보이는 모습 그대로, 직접 넣은 요소로 남긴다 */
function detach(s: Omit<Slide, 'layout' | 'spare'>): Slide {
  const groups = Object.entries(s.groups).map(([id, g]) => [id, { ...g, slot: undefined }])
  const els = s.els.map(e => ({ ...e, slot: undefined }))
  return { ...s, els, groups: Object.fromEntries(groups), layout: BLANK, spare: {} }
}
function fromV2({ theme: { point, ...theme }, slides, ...doc }: DocV2): DocV4 {
  const names = renamed(point)
  const recolored = JSON.parse(JSON.stringify(slides), (_, value: unknown) =>
    typeof value === 'string' && !value.startsWith('data:')
      ? value.replace(/var\(--c-(\w+)\)/g, (old, name: string) => names[name] ?? old)
      : value
  ) as Slide[]
  return { ...doc, v: 4, theme: { ...theme, mood: DEFAULT_THEME.mood }, slides: recolored.map(detach) }
}
const lockLayout = (s: Slide): Slide => ({ ...s, els: s.els.map(e => (e.slot ? { ...e, locked: true } : e)) })

/** 지금 모양을 처음 값으로 삼는다 */
const remember = (s: Slide): Slide => {
  const els = s.els.map(e => (e.slot && e.type === 'icon' ? { ...e, made: { icon: e.icon } } : e))
  return bornAll({ ...s, els })
}

function toV4(doc: DocV4 | DocV3 | DocV2 | DocV1): DocV4 {
  if (doc.v === 4) return doc
  if (doc.v === 3) return { ...doc, v: 4, slides: doc.slides.map(lockLayout) }
  if (doc.v === 2) return fromV2(doc)
  return { ...doc, v: 4, theme: DEFAULT_THEME, slides: doc.slides.map(detach) }
}
function toV5(doc: Exclude<SavedDoc, Doc | DocV13 | DocV12 | DocV11 | DocV10 | DocV9 | DocV8 | DocV7 | DocV6>): DocV5 {
  if (doc.v === 5) return doc
  const last = toV4(doc)
  return { ...last, v: 5, slides: last.slides.map(remember) }
}

const isLogo = (e: El) => e.slot === LOGO_SLOT
const dropLogo = (s: Slide): Slide => ({ ...s, els: s.els.filter(e => !isLogo(e)) })

/** 여덟째 형식까지 쓰던 여백 */
const WIDE_MOOD: Mood = {
  ...MOODS.basic,
  margin: 97,
  edge: 86,
  logoRow: { top: { edge: 72, gap: 28 }, bottom: { edge: 60, gap: 40 } }
}
/** 여섯째 형식까지 쓰던 여백과 글자 크기 */
const { text } = MOODS.basic
const BIG_MOOD: Mood = {
  ...WIDE_MOOD,
  text: { ...text, item: { ...text.item, fs: 42 }, body: { ...text.body, fs: 32 } }
}
/** 일곱째 형식까지 쓰던 로고 자리 */
const LOGO_LEFT = ['signs', 'device']
const oldLogoAt = ({ id, logo }: Layout): LogoPlace => logo ?? (LOGO_LEFT.includes(id) ? 'topLeft' : 'topRight')

/** 사진 옆의 선을 없애고, 사진을 목록의 윗줄까지 채운다 */
function refitDevice(s: Slide): Slide {
  if (s.layout.id !== 'device') return s
  const top = s.els.find(e => e.slot === 'ruleTop')
  const els = s.els.filter(e => e.slot !== 'column')
  return { ...s, els: top ? els.map(e => (e.slot === 'photo' ? { ...e, h: top.y - e.y } : e)) : els }
}
/** 바탕에 따라 달라지는 색에 새 이름을 준다. 사진을 짚는 점처럼 늘 흰 것은 그대로 둔다 */
const CARD_SLOT = /(^|\.)(card|panel|box)$/
function renameGrounds(s: Slide): Slide {
  const swap = (value: string | undefined, from: ColorName, to: ColorName) =>
    value === color(from) ? color(to) : value
  const els = s.els.map(e => {
    if (e.type !== 'shape' || e.fill !== color('white') || !(e.role === 'bg' || CARD_SLOT.test(e.slot ?? ''))) return e
    const fill = color('card')
    return { ...e, fill, ...(e.made?.fill === e.fill && { made: { ...e.made, fill } }) }
  })
  return { ...s, bg: swap(s.bg, 'soft', 'field')!, bgTo: swap(s.bgTo, 'tint', 'fade'), els }
}
const refit = (doc: Doc): Doc => ({ ...doc, slides: doc.slides.map(s => renameGrounds(refitDevice(s))) })

/** 예전 규칙(old)으로 배치한 from을 next의 디자인으로 다시 배치하는 동작 */
export type Renew = (from: Doc, next: Doc, old: Partial<Env>) => Promise<Doc>

async function relaid(doc: Exclude<SavedDoc, Doc | DocV13 | DocV12 | DocV11>, renew: Renew): Promise<Doc> {
  if (doc.v === 10 || doc.v === 9) return { ...doc, v: 14 }
  if (doc.v === 8 || doc.v === 7 || doc.v === 6) {
    const same: Doc = { ...doc, v: 14 }
    const mood = doc.v === 6 ? BIG_MOOD : WIDE_MOOD
    return renew(same, same, doc.v === 8 ? { mood } : { mood, logoAt: oldLogoAt })
  }
  const last = toV5(doc)
  // 로고가 없을 때의 배치는 여섯째 형식과 같으므로, 로고를 뺐다가 다시 놓는다
  const bare: Doc = { ...last, v: 14, theme: { ...last.theme, logo: null }, slides: last.slides.map(dropLogo) }
  const next = await renew(bare, { ...bare, theme: last.theme }, { mood: BIG_MOOD })
  // 직접 지운 로고는 다시 넣지 않는다
  return { ...next, slides: next.slides.map((s, i) => (last.slides[i].els.some(isLogo) ? s : dropLogo(s))) }
}

/** 로고에 색을 적고, 로고에 바로 준 투명도는 로고의 모습으로 옮긴다 */
function completeLogo(s: Slide, shared: Theme): Slide {
  const logo = s.els.find(isLogo)
  if (logo?.type !== 'image') return s
  const { tone } = logoStyleOf(s.layout, themeOf(shared, s))
  const els = s.els.map(e => (e === logo ? { ...logo, logoTone: logo.logoTone ?? tone } : e))
  if (logo.opacity === 1) return { ...s, els }
  const logoStyle = { ...s.layout.logoStyle, opacity: Math.round(logo.opacity * 100) }
  return { ...s, els, layout: { ...s.layout, logoStyle } }
}

/** 목록의 위아래 선을 지금 굵기로. 굵기를 직접 바꾼 선은 그대로 둔다 */
const OLD_RULE = { slot: /^rule(Top|Bottom)?$|Rule$/, sw: 5 }
const thinRules = (s: Slide): Slide => ({
  ...s,
  els: s.els.map(e =>
    e.type === 'line' && e.sw === OLD_RULE.sw && OLD_RULE.slot.test(e.slot ?? '') ? { ...e, sw: LINE_WIDTH } : e
  )
})

/** `stages`의 사진을 덮는 색과 그 위의 글자에 새 이름을 준다. 다른 색으로 바꾼 것은 그대로 둔다 */
function nameShades(s: Slide): Slide {
  if (s.layout.id !== 'stages') return s
  const els = s.els.map(e => {
    if (e.slot && e.type === 'image' && e.tone === color('main')) return { ...e, tone: color('shade') }
    if (e.slot && e.type === 'text' && e.color === color('onMain')) return { ...e, color: color('onShade') }
    return e
  })
  return { ...s, els }
}
const restyle = (s: Slide) => nameShades(thinRules(s))

const withGround = <T extends SavedDoc>(doc: T): T =>
  'theme' in doc ? { ...doc, theme: { ...doc.theme, ground: DEFAULT_THEME.ground } } : doc

export async function upgrade(doc: SavedDoc, renew: Renew): Promise<Doc> {
  if (doc.v === 14) return doc
  if (doc.v === 13) return { ...doc, v: 14, slides: doc.slides.map(nameShades) }
  if (doc.v === 12) return { ...doc, v: 14, slides: doc.slides.map(restyle) }
  const last = doc.v === 11 ? doc : refit(await relaid(withGround(doc), renew))
  return { ...last, v: 14, slides: last.slides.map(s => restyle(completeLogo(s, last.theme))) }
}
