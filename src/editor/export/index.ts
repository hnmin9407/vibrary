/** 슬라이드를 웹에 올릴 이미지로 저장한다. 한 장이면 JPG, 여러 장이면 ZIP 하나로 */
import { zipSync } from 'fflate'
import { download, fileName } from '../../storage/download'
import { shareable } from '../../storage/imageFile'
import type { Theme } from '../model/theme'
import type { Doc, Slide } from '../model/types'
import { slidePicture } from './picture'

/** 슬라이드 뒤에 함께 넣을 이미지 */
interface Extra {
  name: string
  src: string
}
interface What {
  slides?: Slide[]
  /** 메인색. 여럿이면 색마다 폴더를 나눈다 */
  mains?: string[]
  /** 이 디자인에 맞는, 함께 넣을 이미지들 */
  extrasFor?: (theme: Theme) => Extra[]
}
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' }
const extensionOf = ({ type }: Blob) => EXTENSIONS[type] ?? type.replace('image/', '')

export async function saveImages(
  doc: Doc,
  title: string,
  { slides = doc.slides, mains = [doc.theme.main], extrasFor = () => [] }: What = {}
) {
  const pictures: [string, Blob][] = []
  // 한 장씩 차례로 그린다
  for (const [i, main] of mains.entries()) {
    const folder = mains.length > 1 ? `${String(i + 1).padStart(2, '0')}/` : ''
    const colored = { ...doc, theme: { ...doc.theme, main } }
    for (const slide of slides) {
      const name = `${fileName(title)} ${doc.slides.indexOf(slide) + 1}.jpg`
      pictures.push([folder + name, await slidePicture(slide, colored)])
    }
    for (const [at, { name, src }] of extrasFor(colored.theme).entries()) {
      const picture = await (await fetch(await shareable(src))).blob()
      const number = doc.slides.length + at + 1
      pictures.push([`${folder}${fileName(title)} ${number} ${name}.${extensionOf(picture)}`, picture])
    }
  }
  const [[name, picture]] = pictures
  if (pictures.length === 1) return download(name, picture)
  const files = pictures.map(async ([name, blob]) => [name, new Uint8Array(await blob.arrayBuffer())] as const)
  // JPG는 더 줄지 않으므로 묶기만 한다
  const zip = zipSync(Object.fromEntries(await Promise.all(files)), { level: 0 })
  download(`${fileName(title)}.zip`, new Blob([zip], { type: 'application/zip' }))
}
