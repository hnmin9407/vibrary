/** 그림 안에서는 바깥 글꼴을 쓸 수 없어, 쓰인 글자의 글꼴 파일을 CSS에 담는다 */
import { METRICS_CSS } from '../../fontMetrics'
import { covers, drawnWeight, FONTS } from '../fonts'

interface Face {
  family: string
  weight: string
  /** 이 파일이 가진 글자. 없으면 모두 */
  range: string
  url: string
  /** 파일 자리에 src를 넣은 @font-face */
  css: (src: string) => string
}
const unquote = (name: string) => name.trim().replace(/^['"]|['"]$/g, '')

/** 앱에 담은 글꼴 */
function heldFaces(): Face[] {
  return [...document.styleSheets].flatMap(sheet =>
    [...sheet.cssRules].flatMap(rule => {
      if (!(rule instanceof CSSFontFaceRule)) return []
      const read = (name: string) => rule.style.getPropertyValue(name)
      const [, path] = /url\("([^"]+)"\)/.exec(read('src')) ?? []
      if (!path) return []
      return {
        family: unquote(read('font-family')),
        weight: read('font-weight') || '400',
        range: read('unicode-range'),
        url: new URL(path, sheet.href ?? document.baseURI).href,
        css: src => rule.cssText.replace(/src:[^;]+;/, `src: ${src};`)
      }
    })
  )
}
/** 주소에서 받는 글꼴 */
const linkedFaces: Face[] = FONTS.flatMap(({ family, faces = [] }) =>
  faces.map(({ weight, url }) => ({
    family,
    weight,
    range: '',
    url,
    css: src => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: ${src}; ${METRICS_CSS} }`
  }))
)

/** 글꼴과 굵기마다 쓰인 글자 */
function lettersIn(host: HTMLElement) {
  const used = new Map<string, { family: string; weight: number; letters: Set<number> }>()
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const { fontFamily, fontWeight } = getComputedStyle(walker.currentNode.parentElement!)
    for (const family of fontFamily.split(',').map(unquote)) {
      const weight = drawnWeight(family, Number(fontWeight))
      const key = `${family} ${weight}`
      const entry = used.get(key) ?? { family, weight, letters: new Set() }
      for (const letter of walker.currentNode.nodeValue!) entry.letters.add(letter.codePointAt(0)!)
      used.set(key, entry)
    }
  }
  return [...used.values()]
}
function hasAny(range: string, letters: Set<number>) {
  if (!range) return true
  const spans = range.split(',').map(part => {
    const [from, to = from] = part.trim().slice(2).split('-')
    return [parseInt(from.replaceAll('?', '0'), 16), parseInt(to.replaceAll('?', 'f'), 16)]
  })
  return [...letters].some(letter => spans.some(([from, to]) => from <= letter && letter <= to))
}

const files = new Map<string, Promise<string>>()
async function download(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(url)
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
/** 받지 못한 파일은 다음에 다시 받는다 */
function fileOf(url: string) {
  const found = files.get(url)
  if (found) return found
  const file = download(url)
  files.set(url, file)
  file.catch(() => files.delete(url))
  return file
}

/** host에 쓰인 글자를 그리는 데 필요한 @font-face */
export async function fontCss(host: HTMLElement) {
  const used = lettersIn(host)
  const faces = [...heldFaces(), ...linkedFaces].filter(face =>
    used.some(u => u.family === face.family && covers(face.weight, u.weight) && hasAny(face.range, u.letters))
  )
  const rules = await Promise.all(faces.map(async face => face.css(`url("${await fileOf(face.url)}")`)))
  return rules.join('\n')
}
