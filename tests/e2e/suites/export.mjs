/** 이미지 저장: 파일의 이름과 크기, 편집 화면과 같은 모습 */
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'

const PHOTO = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#a43"/><circle cx="20" cy="15" r="9" fill="#fd6"/></svg>')}`
export default async ({ page, t, button, near }) => {
  const dialog = page.getByRole('dialog', { name: '이미지 저장' })
  const save = async slides => {
    await button('이미지 저장')
    await button(slides, dialog)
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), button('저장', dialog)])
    return { name: file.suggestedFilename(), data: await readFile(await file.path()) }
  }
  /** 두 그림에서 눈에 띄게 다른 점의 비율(%) */
  const difference = (jpg, png) =>
    page.evaluate(
      async ([jpg, png]) => {
        const read = async src => {
          const picture = await createImageBitmap(await (await fetch(src)).blob())
          const canvas = Object.assign(document.createElement('canvas'), { width: 270, height: 270 })
          const pen = canvas.getContext('2d')
          pen.imageSmoothingQuality = 'high'
          pen.drawImage(picture, 0, 0, 270, 270)
          return { w: picture.width, h: picture.height, data: pen.getImageData(0, 0, 270, 270).data }
        }
        const [a, b] = [await read(jpg), await read(png)]
        const off = a.data.reduce((n, v, i) => n + (Math.abs(v - b.data[i]) > 70 ? 1 : 0), 0)
        return { w: a.w, h: a.h, off: (off / a.data.length) * 100 }
      },
      [`data:image/jpeg;base64,${jpg.toString('base64')}`, `data:image/png;base64,${png.toString('base64')}`]
    )
  const look = async () => {
    await page.evaluate(() => S.select([]))
    await page.mouse.move(5, 500)
    return page.locator('.page').first().screenshot()
  }

  await page.evaluate(async src => {
    await A.setTheme({ logo: { src, w: 40, h: 30 } })
    const s = S.slide()
    const photo = s.els.find(e => e.slot === 'photo')
    S.commit({ ...s, els: s.els.map(e => (e === photo ? { ...e, src, natW: 40, natH: 30 } : e)) })
  }, PHOTO)
  const one = await save('이 슬라이드')
  t('제목과 번호로 된 이름', one.name === '제목 없음 1.jpg', one.name)
  const same = await difference(one.data, await look())
  t('1080 크기', same.w === 1080 && same.h === 1080, same)
  t('사진과 로고까지 화면과 같음', near(same.off, 0, 0.3), same)

  const { name, data } = await save('전체 슬라이드')
  const files = Object.entries(unzipSync(data))
  t('모든 슬라이드를 ZIP으로', name.endsWith('.zip') && files.length === 5, [name, files.length])
  for (const [i, [file, jpg]] of files.entries()) {
    await page.evaluate(i => S.goTo(S.get().doc.slides[i].id), i)
    const { off } = await difference(Buffer.from(jpg), await look())
    t(`${i + 1}번 슬라이드가 화면과 같음`, file.endsWith(` ${i + 1}.jpg`) && near(off, 0, 0.3), [file, off])
  }
}
