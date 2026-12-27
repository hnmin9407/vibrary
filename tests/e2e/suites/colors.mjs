/** 메인색 여럿: 더하기, 골라 보기, 색마다 저장, 거래처에서 정한 색으로 시작 */
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'

export default async ({ page, t, wait, ready, button, tab, left }) => {
  const theme = () => page.evaluate(() => S.get().doc.theme)
  const paint = async (label, color, within = left) => {
    await button(label, within)
    await page
      .getByRole('button', { name: `${label} ${color}`, exact: true })
      .first()
      .click()
    await page.keyboard.press('Escape')
    await wait(100)
  }
  const dots = page.locator('.editor .color-dots button')
  await button('공통')
  t('칸은 처음부터 둘', (await left.locator('.main-color').count()) === 2)
  t('한 가지면 색을 고르는 점이 없음', (await dots.count()) === 0)
  await paint('색 2', '#B5476A')
  t(
    '둘째 색을 더하고 바로 보임',
    (await theme()).mains.join() === '#2b6496,#b5476a' && (await theme()).main === '#b5476a'
  )
  await button('색 추가', left)
  t('셋째 색', (await dots.count()) === 3 && (await theme()).mains.length === 3)

  // 골라 보기
  await page.evaluate(() => A.setTheme({ main: '#1f6f5c' }, 'one'))
  await dots.first().click()
  let now = await page.evaluate(() => ({ main: S.get().doc.theme.main, own: S.slide().look?.main }))
  t('첫 색으로 봄', now.main === '#2b6496' && (await dots.first().getAttribute('aria-pressed')) === 'true', now)
  t('따로 정한 슬라이드의 색은 그대로', now.own === '#1f6f5c', now)
  await button('되돌리기')
  await button('되돌리기')

  // 색마다 저장
  const dialog = page.getByRole('dialog', { name: '이미지 저장' })
  const save = async (...ranges) => {
    await button('이미지 저장')
    for (const range of ranges) await button(range, dialog)
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), button('저장', dialog)])
    return unzipSync(await readFile(await file.path()))
  }
  const files = await save('이 슬라이드', '전체 색')
  const names = Object.keys(files)
  t('색마다 폴더', names.length === 3 && names[0].startsWith('01/') && names[1].startsWith('02/'), names)
  const sizes = new Set(Object.values(files).map(f => Buffer.from(f).toString('base64')))
  t('색마다 다른 그림', sizes.size === 3)
  t('저장해도 보던 색은 그대로', (await theme()).main === (await theme()).mains[2])
  t('마지막에 고른 색 범위를 기억', Object.keys(await save('전체 슬라이드')).length === 15)
  t('이 색만 전체 슬라이드', Object.keys(await save('이 색')).length === 5)

  // 원고 화면에서 골라 보기
  await wait(1000)
  await tab('작업', '원고')
  await page.locator('.writer[aria-busy=false]').waitFor()
  await button('색 2', page.locator('.writer'))
  await wait(1200)
  await tab('작업', '이미지')
  await wait(300)
  t('원고에서 고른 색으로 이미지를 엶', (await theme()).main === (await theme()).mains[1], await theme())
  await page.reload()
  await ready()
  t('원고에서 고른 색이 남음', (await theme()).main === (await theme()).mains[1], await theme())
  await button('공통')
  await dots.nth(2).click()

  await button('색 3 지우기', left)
  t('지우면 첫 색을 보임', (await theme()).mains.length === 2 && (await theme()).main === '#2b6496')
  await wait(1000)
  await page.reload()
  await ready()
  t('새로 고쳐도 남음', (await dots.count()) === 2)
  await button('공통')
  await button('색 기본값으로', left)
  t('되돌리면 거래처의 색', (await dots.count()) === 0)

  // 거래처에서 정한 색
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await page.evaluate(() => (location.hash = '#/client'))
  await page.getByRole('tab', { name: '블로그' }).click()
  await button('메인색')
  await wait(400)
  const { x, width } = await page.locator('.color-window').boundingBox()
  t('넓은 칸에서도 색 창이 화면 안에 열림', x >= 0 && x + width <= page.viewportSize().width, [x, width])
  await page.keyboard.press('Escape')
  await paint('색 2', '#B5476A', page.locator('.settings'))
  t(
    '예시도 그 색으로',
    await page
      .locator('.samples')
      .evaluate(el => el.innerHTML.includes('181, 71, 106') || el.innerHTML.includes('#b5476a'))
  )
  const worksMains = () =>
    page.evaluate(() => B.library().works.map(w => (w.doc.theme.mains ?? [w.doc.theme.main]).join()))
  t('저장하기 전에는 작업의 색이 그대로', (await worksMains())[0] === '#2b6496', await worksMains())
  await button('저장')
  await wait(300)
  t('저장하면 이미 만든 작업도 거래처의 색을 따름', (await worksMains())[0] === '#2b6496,#b5476a', await worksMains())
  await page.evaluate(() => B.addWork(B.library().clients[0].id))
  await tab('작업', '이미지')
  await button('직접 만들기')
  await ready()
  t(
    '설정에서 색 2를 보고 있었어도 새 작업은 메인색으로 시작',
    (await dots.count()) === 2 && (await theme()).main === '#2b6496'
  )

  // 작업에서 따로 정한 색
  await button('공통')
  await paint('메인색', '#6A4C93')
  await wait(1000)
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await page.evaluate(() => (location.hash = '#/client'))
  await page.getByRole('tab', { name: '블로그' }).click()
  await paint('메인색', '#C2552D', page.locator('.settings'))
  await button('저장')
  await wait(300)
  const [followed, own] = await worksMains()
  t('거래처의 색을 따르던 작업만 바뀜', followed === '#c2552d,#b5476a' && own === '#6a4c93,#b5476a', [followed, own])
  await page.reload()
  await page.waitForFunction(() => window.B?.library().works.length === 2)
  t(
    '새로 고쳐도 남음',
    (await worksMains()).toSorted().join(' ') === [followed, own].toSorted().join(' '),
    await worksMains()
  )
}
