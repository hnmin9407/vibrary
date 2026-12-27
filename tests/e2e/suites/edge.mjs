/** 화면 배율이 딱 떨어지지 않아도 슬라이드 가장자리로 다른 색이 새지 않는다 */
import { startWork } from '../harness.mjs'

const DARK = 60

export default async ({ page: main, t }) => {
  const context = await main.context().browser().newContext({ deviceScaleFactor: 1.25 })
  const page = await context.newPage()
  await startWork(page)
  await page.locator('.editor').getByRole('button', { name: '어두운 화면' }).click()
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 9, height: 9 })
    const paper = canvas.getContext('2d')
    paper.fillStyle = '#ffffff'
    paper.fillRect(0, 0, 9, 9)
    const bgPhoto = { src: canvas.toDataURL(), opacity: 100, blur: 0, blend: 'multiply' }
    S.commit({ ...S.slide(), els: [], bg: '#212121', bgPhoto })
  })
  /** 가로와 세로 가운데 줄에서 가장 밝은 값 */
  const brightest = async () => {
    const box = await page.locator('.page').boundingBox()
    const clip = { x: box.x - 3, y: box.y - 3, width: box.width + 6, height: box.height + 6 }
    const shot = (await page.screenshot({ clip })).toString('base64')
    return page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const { width, height } = image
      const paper = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')
      paper.drawImage(image, 0, 0)
      const row = paper.getImageData(0, height >> 1, width, 1).data
      const column = paper.getImageData(width >> 1, 0, 1, height).data
      return Math.max(...[...row, ...column].filter((_, i) => i % 4 === 0))
    }, shot)
  }
  const leaks = []
  const zooms = new Set()
  for (let i = 0; i < 16; i++) {
    await page.setViewportSize({ width: 1540 + i * 7, height: 1090 + i * 3 })
    await page.waitForTimeout(60)
    const zoom = await page.getByRole('button', { name: '화면에 맞추기' }).textContent()
    zooms.add(zoom)
    const value = await brightest()
    if (value > DARK) leaks.push(`${zoom} ${value}`)
  }
  t('화면 맞춤 81%를 거침', zooms.has('81%'), [...zooms])
  t('섞은 바탕의 가장자리에 밝은 선이 없음', !leaks.length, leaks)
  await context.close()
}
