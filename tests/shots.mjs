/** 눈으로 확인할 화면을 저장한다: node tests/shots.mjs <폴더> */
import { open } from './e2e/harness.mjs'

const out = process.argv[2]
const { browser, page } = await open({ width: 1366, height: 768 })
const shot = name => page.screenshot({ path: `${out}/${name}.png` })
const text = page.locator('[data-slide] [data-el]')
await page.waitForTimeout(800)
await shot('none')
await text
  .last()
  .click({ force: true, position: { x: 1, y: 1 } })
  .catch(() => {})
await page.evaluate(() => S.select([S.slide().els.find(e => e.slot === 'title').id]))
await shot('text')
await page.locator('.th').nth(1).click()
await page.evaluate(() => S.select([S.slide().els.find(e => e.role).gid]))
await shot('card')
await page.evaluate(() =>
  S.select(
    S.slide()
      .els.slice(0, 1)
      .map(e => e.id)
  )
)
const box = await page.locator('.sel').first().boundingBox()
await page.mouse.click(box.x + 20, box.y + 20, { button: 'right' })
await shot('menu')
await browser.close()
