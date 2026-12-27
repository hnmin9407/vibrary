/** 폴더: 거래처의 작업을 묶는다. 폴더를 지워도 작업은 남는다 */
export default async ({ page, t, wait, button }) => {
  const list = page.getByRole('navigation', { name: '거래처' })
  const client = list.getByRole('button', { name: /^거래처 1/ })
  const folder = name => page.getByRole('article', { name, exact: true }).filter({ has: page.locator('.folder-art') })
  const tiles = page.locator('.work-tile:has(.mat)')
  const name = page.getByRole('textbox', { name: '폴더 이름' })
  /** 놓기 직전의 카드와 받을 자리의 수 */
  let held
  const drag = async to => {
    const from = await tiles.first().locator('.mat').boundingBox()
    const box = await to.boundingBox()
    await page.mouse.move(from.x + 40, from.y + 40)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 })
    held = await page.evaluate(() => [
      document.querySelectorAll('.drag-card').length,
      document.querySelectorAll('[data-over=true]').length
    ])
    await page.mouse.up()
    await wait(500)
  }
  const inside = () => page.evaluate(() => B.library().works.filter(w => w.folderId).length)
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })

  await button('새 작업')
  await page.getByRole('menuitem', { name: '새 폴더', exact: true }).click()
  await name.waitFor()
  await page.keyboard.type('여름 시술')
  await page.keyboard.press('Enter')
  await wait(200)
  t('만들자마자 이름을 씀', (await name.inputValue()) === '여름 시술')
  t('빈 폴더에는 작업이 없음', (await tiles.count()) === 0)
  const filled = () => folder('여름 시술').locator('.folder-art').getAttribute('data-filled')

  await button('뒤로')
  const empty = await filled()
  await drag(folder('여름 시술'))
  t('끌어다 넣음', (await inside()) === 1)
  t('끄는 동안 카드가 따라오고 받을 자리가 표시됨', held.join() === '1,1', held)
  t('놓으면 카드가 남지 않음', (await page.locator('.drag-card').count()) === 0)
  t('든 것이 있으면 그림이 바뀜', empty === 'false' && (await filled()) === 'true')
  t('밖에는 폴더만 보임', (await tiles.count()) === 0 && (await folder('여름 시술').count()) === 1)
  await page.getByRole('textbox', { name: '작업 찾기' }).fill('제목 없음')
  t('찾으면 폴더 안의 작업도 보임', (await tiles.count()) === 1)
  await page.getByRole('textbox', { name: '작업 찾기' }).fill('')
  const face = folder('여름 시술').locator('.open')
  await face.click()
  t(
    '한 번 누르면 고르기만 함',
    (await face.getAttribute('aria-pressed')) === 'true' && (await page.locator('.folder-art').count()) === 1
  )
  await page.locator('.shelf h2').first().click()
  t('빈 곳을 누르면 풀림', (await face.getAttribute('aria-pressed')) === 'false')
  await face.dblclick()
  await drag(client)
  await button('뒤로')
  t('거래처로 끌면 꺼냄', (await inside()) === 0)

  await drag(page.locator('.shelf h2').first())
  t('받지 않는 곳에 놓으면 그대로', (await inside()) === 0 && held.join() === '1,0', held)
  t('놓아도 작업이 열리지 않음', (await page.locator('.window').count()) === 0)

  const menu = async item => {
    await button('더 보기', tiles.first())
    await page.getByRole('menuitem', { name: '이동', exact: true }).hover()
    await page.getByRole('menu', { name: '이동' }).getByRole('menuitem', { name: item, exact: true }).click()
    await wait(300)
  }
  await menu('여름 시술')
  t('메뉴로 넣음', (await inside()) === 1)
  await folder('여름 시술').locator('.open').dblclick()
  await menu('폴더에서 꺼내기')
  await button('뒤로')
  t('메뉴로 꺼냄', (await inside()) === 0)
  await menu('새 폴더')
  t('새 폴더를 만들어 넣고 그 폴더를 엶', (await name.inputValue()) === '새 폴더' && (await tiles.count()) === 1)

  const rail = page.getByRole('group', { name: '즐겨찾는 폴더' })
  await button('즐겨찾기')
  await button('뒤로')
  await rail.getByRole('button', { name: '새 폴더' }).click()
  t('즐겨찾는 폴더를 왼쪽 메뉴에서 엶', (await name.inputValue()) === '새 폴더')
  await button('즐겨찾기 해제')
  await rail.waitFor({ state: 'detached' })
  t('즐겨찾기를 풀면 메뉴에서 빠짐', (await rail.count()) === 0)
  await button('뒤로')
  const star = async item => {
    await folder('새 폴더').locator('.open').click({ button: 'right' })
    await page.getByRole('menuitem', { name: item, exact: true }).click()
    await page.locator('.menu').waitFor({ state: 'detached' })
  }
  await star('즐겨찾기')
  const starred = await rail.count()
  await star('즐겨찾기 해제')
  t('오른쪽 클릭으로 넣고 뺌', starred === 1 && (await rail.count()) === 0)
  await folder('새 폴더').locator('.open').dblclick()

  await button('새 작업')
  await page.locator('.writer[aria-busy=false]').waitFor()
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  t(
    '이미지가 없는 작업은 문서 그림',
    (await page.locator('.document-art').count()) === 1 && (await page.locator('.cover').count()) === 1
  )
  t('폴더에서 만든 작업은 그 폴더에', (await tiles.count()) === 2 && (await inside()) === 2)

  await page.reload()
  await page.locator('.shelf').waitFor()
  t('새로 고쳐도 남음', (await page.locator('.folder-art').count()) === 2 && (await inside()) === 2)
  await folder('새 폴더').locator('.open').dblclick()
  await button('폴더 지우기')
  await wait(600)
  await button('폴더 지우기')
  await wait(300)
  t('폴더만 지워지고 작업은 남음', (await folder('새 폴더').count()) === 0 && (await tiles.count()) === 2)
  t('작업은 폴더 밖으로 나옴', (await inside()) === 0)

  // 거래처가 여럿이면 누구의 것인지 옆 메뉴에서 고른다
  await page.evaluate(async () => {
    await B.addClient()
    location.hash = '#/'
    B.show(null)
  })
  await button('새 작업')
  await page.getByRole('menuitem', { name: '새 폴더', exact: true }).hover()
  await page.getByRole('menu', { name: '새 폴더' }).getByRole('menuitem', { name: '거래처 2' }).click()
  await wait(300)
  t(
    '고른 거래처에 폴더를 만듦',
    await page.evaluate(() => B.library().folders.at(-1).clientId === B.library().clients[1].id)
  )
}
