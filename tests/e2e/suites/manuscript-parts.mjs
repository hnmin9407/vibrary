/** 원고와 이미지 탭, 원고의 저장과 버전 */
import { openManuscript } from './writing.mjs'

export default async h => {
  const { page, t, tab, button, wait, left, ready } = h
  const { block, blocks } = await openManuscript(h)
  const title = page.getByRole('textbox', { name: '제목', exact: true })
  await block(0).click()
  await page.keyboard.type('원고의 제목')
  t('원고의 제목이 작업의 제목', (await title.inputValue()) === '원고의 제목', await title.inputValue())
  await page.keyboard.press('Enter')
  await page.keyboard.type('첫 문단')

  await tab('작업', '이미지')
  await ready()
  await wait(1000)
  t('이미지 탭에서도 같은 제목', (await title.inputValue()) === '원고의 제목')
  const layout = await page.evaluate(() => S.slide().layout.id)
  await page.evaluate(() => A.applyLayout('stages'))
  await wait(1000)
  await tab('작업', '원고')
  await block(1).click()
  await page.keyboard.press('Control+z')
  t(
    '탭마다 따로 되돌림',
    !(await blocks())[1].includes('첫 문단') && (await page.evaluate(() => S.slide().layout.id)) !== layout
  )
  await page.keyboard.press('Control+y')
  t('다시 하기', (await blocks())[1] === 'P:첫 문단', await blocks())

  // 저장
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  t('보관함에도 원고의 제목', (await page.locator('.work-tile b').textContent()) === '원고의 제목')
  await page.locator('.work-tile .open').dblclick()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t('마지막으로 고친 원고가 열림', (await blocks())[1] === 'P:첫 문단', await blocks())
  await page.reload()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t('새로 고쳐도 그대로', (await blocks())[1] === 'P:첫 문단', await blocks())

  // 버전
  await page.keyboard.press('Control+s')
  await wait(300)
  await block(1).click()
  await page.keyboard.press('End')
  await page.keyboard.type(' 고침')
  await wait(1200)
  await button('버전')
  const past = left.locator('.outline button')
  await past.first().click()
  const old = page.locator('.desk .changed')
  t('지난 원고에서 달라진 문단을 표시', (await old.allInnerTexts()).join() === '첫 문단', await old.allInnerTexts())
  await button('이 버전으로')
  await page.getByRole('toolbar', { name: '서식' }).waitFor()
  t('지난 원고로 돌아감', (await blocks())[1] === 'P:첫 문단', await blocks())
  await wait(300)
  t('돌아가도 버전은 늘지 않음', (await past.count()) === 1, await past.count())
  await button('되돌리기')
  t('돌아간 것도 되돌림', (await blocks())[1] === 'P:첫 문단 고침', await blocks())
  await tab('작업', '이미지')
  await ready()
  await button('버전')
  await wait(300)
  t('이미지의 버전에는 원고가 섞이지 않음', (await left.locator('.tile').count()) === 0)

  // 복제
  await page.evaluate(() => B.copyWork(B.library().works[0]))
  t(
    '복제하면 원고도 함께',
    await page.evaluate(() => JSON.stringify(B.library().works[1].manuscript).includes('첫 문단'))
  )
}
