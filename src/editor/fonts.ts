/** 고를 수 있는 글꼴. faces가 없는 글꼴은 앱에 담겨 있고, 있는 글꼴은 처음 쓸 때 그 주소에서 받는다 */
import { DEFAULT_FONT, WEIGHTS } from './config'

interface FontFace {
  /** 굵기 하나, 또는 '100 900'처럼 이 파일이 맡는 범위 */
  weight: string
  url: string
}
interface Font {
  family: string
  name: string
  /** 가진 굵기. 쓰는 법은 FontFace의 weight와 같다 */
  weights: string[]
  faces?: FontFace[]
}

const NOONNU = 'https://cdn.jsdelivr.net/gh/projectnoonnu/'
/** 눈누가 2026년부터 글꼴을 올리는 곳 */
const NOONNU_NEW = 'https://cdn.jsdelivr.net/gh/Project-Noonnu/'
const GITHUB = 'https://cdn.jsdelivr.net/gh/'
const NAVER = 'https://hangeul.pstatic.net/hangeul_static/webfont/'

const font = (family: string, name: string, faces: FontFace[]): Font => ({
  family,
  name,
  weights: faces.map(f => f.weight),
  faces
})
/** 앱에 담은 글꼴 */
const held = (family: string, name: string, ...weights: string[]): Font => ({ family, name, weights })
/** 파일이 하나인 글꼴. 굵기를 조절할 수 있는 파일이면 그 범위를 적는다 */
const single = (url: string, weight = '400'): FontFace[] => [{ weight, url }]
/** 굵기마다 파일이 있는 글꼴. *은 파일 이름에서 굵기가 들어갈 자리 */
const files = (url: string, names: Record<number, string>): FontFace[] =>
  Object.entries(names).map(([weight, name]) => ({ weight, url: url.replace('*', name) }))

/** 굵기의 번호와 이름이 함께 적힌 파일 */
const NUMBERED = {
  300: '3Light',
  400: '4Regular',
  500: '5Medium',
  600: '6SemiBold',
  700: '7Bold',
  800: '8ExtraBold',
  900: '9Black'
}

export const FONT_GROUPS: { name: string; fonts: Font[] }[] = [
  {
    name: 'Title',
    fonts: [
      font('Paperlogy', '페이퍼로지', files(`${NOONNU}2408-3@1.0/Paperlogy-*.woff2`, NUMBERED)),
      font(
        'S-Core Dream',
        '에스코어드림',
        files(`${NOONNU}noonfonts_six@1.2/S-CoreDream-*.woff`, {
          ...NUMBERED,
          600: '6Bold',
          700: '7ExtraBold',
          800: '8Heavy'
        })
      ),
      font(
        'SB Aggro',
        '어그로체',
        files(`${NOONNU}noonfonts_2108@1.1/SBAggro*.woff`, { 300: 'L', 500: 'M', 700: 'B' })
      ),
      font('Freesentation', '프리젠테이션', files(`${NOONNU}2404@1.0/Freesentation-*.woff2`, NUMBERED)),
      font(
        'Maplestory',
        '넥슨 메이플스토리',
        files(`${NOONNU}noonfonts_20-04@2.1/MaplestoryOTF*.woff`, { 300: 'Light', 700: 'Bold' })
      ),
      font(
        'CookieRun',
        '쿠키런',
        files(`${NOONNU}*.woff`, {
          400: 'noonfonts_2001@1.1/CookieRun-Regular',
          700: 'noonfonts_twelve@1.0/CookieRunOTF-Bold00',
          900: 'noonfonts_twelve@1.0/CookieRunOTF-Black00'
        })
      ),
      font(
        'YK Pureunsup',
        '유한킴벌리 푸른숲체',
        files(`${NOONNU_NEW}2607101517@font-2/font-2/font-2-*.woff2`, { 300: '300', 500: '500', 700: '700' })
      ),
      font(
        'KERIS Baeum',
        '케리스 배움체',
        files(`${NOONNU}2601-3@1.0/KERISBAEUM_*.woff2`, { 300: 'L', 400: 'R', 700: 'B', 800: 'EB' })
      ),
      font(
        'Hakgyoansim Allimjang',
        '학교안심 알림장',
        files(`${NOONNU}2408-5@1.0/HakgyoansimAllimjangTTF-*.woff2`, { 400: 'R', 700: 'B' })
      ),
      font(
        'Hakgyoansim Dunggeunmiso',
        '학교안심 둥근미소',
        files(`${NOONNU}2408-5@1.0/HakgyoansimDunggeunmisoTTF-*.woff2`, { 400: 'R', 700: 'B' })
      ),
      font(
        'KMU Sungkok SemiSerif',
        '국민대학교 성곡 세미세리프',
        single(`${NOONNU_NEW}2607101541@kmu80sungkoksemiserif/kmu80sungkoksemiserif/KMU80SungkokSemiSerif.woff2`)
      ),
      font(
        'YUniverse',
        'Y유니버스체',
        files(`${NOONNU}noonfonts_yuniverse@1.0/YUniverse-*.woff2`, { 300: 'L', 700: 'B' })
      )
    ]
  },
  {
    name: 'Sans Serif',
    fonts: [
      held(DEFAULT_FONT, 'Pretendard', '45 920'),
      font('Wanted Sans', 'Wanted Sans', [
        {
          weight: '400 1000',
          url: `${GITHUB}wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/complete/woff2/WantedSansVariable.woff2`
        }
      ]),
      held('Noto Sans KR', 'Noto Sans KR', '300', '400', '500', '700', '800'),
      font(
        'SUIT',
        '수트',
        single(
          'https://cdn.jsdelivr.net/npm/@sun-typeface/suit@2.0.5/fonts/variable/woff2/SUIT-Variable.woff2',
          '100 900'
        )
      )
    ]
  },
  {
    name: 'Serif',
    fonts: [
      held('Noto Serif KR', 'Noto Serif KR', '400', '600', '700', '900'),
      font(
        'MaruBuri',
        '마루 부리',
        files(`${NAVER}MaruBuri/MaruBuri-*.woff2`, { 300: 'Light', 400: 'Regular', 600: 'SemiBold', 700: 'Bold' })
      ),
      font(
        'Busan Dandi Myungjo',
        '부산 단디명조',
        files(`${NOONNU_NEW}2610132210@l-2/l/부산단디명조*.woff2`, { 300: 'L', 500: 'M', 700: 'B' })
      ),
      font(
        'Eulyoo1945',
        '을유1945',
        files(`${NOONNU}noonfonts_2102-01@1.0/Eulyoo1945-*.woff`, { 400: 'Regular', 600: 'SemiBold' })
      )
    ]
  },
  {
    name: 'Calligraphy',
    fonts: [
      font('Ownglyph Seabreeze', '온글잎 바닷바람', single(`${NOONNU}2510-1@1.1/Ownglyph_the_sea_breeze-Rg.woff2`)),
      font('InkLipquid', '잉크립퀴드체', single(`${NOONNU}noonfonts_one@1.0/InkLipquid.woff`)),
      font('Cafe24 Shiningstar', '카페24 빛나는별', single(`${NOONNU}noonfonts_twelve@1.1/Cafe24Shiningstar.woff`)),
      font('OT Enjoystories', '즐거운 이야기체', single(`${NOONNU}noonfonts_two@1.0/OTEnjoystoriesBA.woff`)),
      font(
        'Hakgyoansim Gaeulsopung',
        '학교안심 가을소풍',
        files(`${NOONNU}noonfonts_2307-2@1.0/HakgyoansimGaeulsopung*.woff2`, { 300: 'L', 700: 'B' })
      )
    ]
  },
  {
    name: 'English',
    fonts: [
      held('Marcellus', 'Marcellus', '400'),
      held('Playfair Display Variable', 'Playfair Display', '400 900'),
      held('Montserrat Variable', 'Montserrat', '100 900'),
      held('Permanent Marker', 'Permanent Marker', '400'),
      held('Oswald Variable', 'Oswald', '200 700'),
      held('Pinyon Script', 'Pinyon Script', '400'),
      held('Cinzel Variable', 'Cinzel', '400 900'),
      held('Bodoni Moda Variable', 'Bodoni Moda', '400 900')
    ]
  }
]
export const FONTS = FONT_GROUPS.flatMap(g => g.fonts)

/** 굵기 하나나 범위(range)에 이 굵기가 드는지 */
export const covers = (range: string, weight: number) => {
  const [from, to = from] = range.split(' ').map(Number)
  return from <= weight && weight <= to
}
/** 이 글꼴이 가진 굵기. 목록에 없는 글꼴이면 모든 굵기 */
export const weightsOf = (family: string) => {
  const font = FONTS.find(f => f.family === family)
  return font ? WEIGHTS.filter(w => font.weights.some(range => covers(range, w.value))) : WEIGHTS
}
/** 글꼴에 없는 굵기를 주었을 때 브라우저가 대신 그리는 굵기 */
export function drawnWeight(family: string, weight: number): number {
  const all = weightsOf(family).map(w => w.value)
  if (all.includes(weight)) return weight
  const lighter = all.filter(w => w < weight).toReversed()
  const heavier = all.filter(w => w > weight)
  const near = weight >= 400 && weight <= 500 ? heavier.filter(w => w <= 500) : []
  return (weight > 500 ? [...heavier, ...lighter] : [...near, ...lighter, ...heavier])[0]
}

/** 앱에 담겨 있지만 처음 화면을 늦추지 않도록 나중에 등록하는 글꼴 */
const HELD = new Set(FONTS.filter(f => !f.faces && f.family !== DEFAULT_FONT).map(f => f.family))
export const loadHeld = () => import('../heldFonts')
export const isHeld = (family: string) => HELD.has(family)
