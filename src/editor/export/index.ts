/** 슬라이드를 웹에 올릴 이미지로 저장한다. 한 장이면 JPG, 여러 장이면 ZIP 하나로 */
import { zipSync } from 'fflate'
import { download, fileName } from '../../storage/download'
import type { Doc, Slide } from '../model/types'
import { slidePicture } from './picture'

interface What {
  slides?: Slide[]
  /** 메인색. 여럿이면 색마다 폴더를 나눈다 */
  mains?: string[]
}
export async function saveImages(
  doc: Doc,
  title: string,
  { slides = doc.slides, mains = [doc.theme.main] }: What = {}
) {
  const pictures: [string, Blob][] = []
  // 한 장씩 차례로 그린다
  for (const [i, main] of mains.entries()) {
    const folder = mains.length > 1 ? `색 ${i + 1} ${main.slice(1).toUpperCase()}/` : ''
    const colored = { ...doc, theme: { ...doc.theme, main } }
    for (const slide of slides) {
      const name = `${fileName(title)} ${doc.slides.indexOf(slide) + 1}.jpg`
      pictures.push([folder + name, await slidePicture(slide, colored)])
    }
  }
  const [[name, picture]] = pictures
  if (pictures.length === 1) return download(name, picture)
  const files = pictures.map(async ([name, blob]) => [name, new Uint8Array(await blob.arrayBuffer())] as const)
  // JPG는 더 줄지 않으므로 묶기만 한다
  const zip = zipSync(Object.fromEntries(await Promise.all(files)), { level: 0 })
  download(`${fileName(title)}.zip`, new Blob([zip], { type: 'application/zip' }))
}
