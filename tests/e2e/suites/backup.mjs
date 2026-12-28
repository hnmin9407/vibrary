/** 백업: 저장한 파일로 지운 작업과 사진까지 되살린다. 사진은 작업과 따로 한 번만 저장한다 */
import { writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const DOT = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='
export default async ({ page, t, wait, ready, button }) => {
  const count = store =>
    page.evaluate(async name => {
      const db = await new Promise(resolve => {
        const request = indexedDB.open('blog-studio')
        request.onsuccess = () => resolve(request.result)
      })
      const all = await new Promise(resolve => {
        const request = db.transaction(name).objectStore(name).getAll()
        request.onsuccess = () => resolve(request.result)
      })
      db.close()
      return { size: all.length, text: JSON.stringify(all) }
    }, store)
  await page.evaluate(src => {
    const s = S.slide()
    const add = id => C.image(10, 10, 100, 100, { id, src })
    S.commit({ ...s, els: [...s.els, add('p1'), add('p2')] })
  }, DOT)
  await wait(1000)
  t('같은 사진은 한 번만 저장', (await count('photos')).size === 1)
  t('작업에는 사진의 이름만', !(await count('works')).text.includes(DOT))
  await page.reload()
  await ready()
  t('다시 열면 사진이 보임', await page.evaluate(src => S.slide().els.at(-1).src === src, DOT))

  await button('작업 닫기')
  const settings = () => page.evaluate(() => (location.hash = '#/settings'))
  const last = page.locator('.setting-row', { hasText: '마지막 백업' }).locator('p')
  await settings()
  t('백업한 적이 없음', (await last.innerText()) === '없음')
  const [file] = await Promise.all([page.waitForEvent('download'), button('백업 저장')])
  const folder = await mkdtemp(join(tmpdir(), 'vibrary-'))
  const saved = join(folder, file.suggestedFilename())
  await file.saveAs(saved)
  await wait(200)
  const year = String(new Date().getFullYear())
  t('마지막으로 백업한 때', (await last.innerText()).startsWith(year), await last.innerText())
  const load = async path => {
    await settings()
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button('백업 불러오기')])
    await chooser.setFiles(path)
    await wait(400)
  }
  await page.evaluate(() => B.removeWork(B.library().works[0].id))
  await page.reload()
  await last.waitFor()
  t('새로 고쳐도 백업한 때가 남음', (await last.innerText()).startsWith(year))
  t('지운 작업의 사진도 지움', (await count('photos')).size === 0)
  await load(saved)
  t('불러오면 알림', (await page.locator('.toast').textContent()) === '불러옴')
  await button('블로그')
  await page.locator('.work-tile').first().waitFor()
  t('불러오면 작업이 돌아옴', (await page.locator('.work-tile').count()) === 1)
  await page.locator('.work-tile .open').dblclick()
  await page.getByRole('button', { name: '이미지', exact: true }).click()
  await ready()
  t('사진도 돌아옴', await page.evaluate(src => S.slide().els.at(-1).src === src, DOT))
  await button('작업 닫기')
  const wrong = join(folder, 'wrong.vibrary')
  await writeFile(wrong, 'x')
  await load(wrong)
  t('다른 파일은 불러오지 않음', (await page.locator('.toast').textContent()) === '불러오지 못함')
  await rm(folder, { recursive: true })
}
