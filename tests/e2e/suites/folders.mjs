/** 폴더: 거래처의 작업을 묶는다. 폴더를 지워도 작업은 남는다 */
export default async ({ page, t, wait, button }) => {
  const blog = page.getByRole('button', { name: '블로그', exact: true })
  const list = page.getByRole('group', { name: '폴더 목록' })
  const listed = name => list.getByRole('button', { name })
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
  t('끄는 동안 카드가 따라오고 받을 폴더가 목록에도 표시됨', held.join() === '1,2', held)
  t('놓으면 카드가 남지 않음', (await page.locator('.drag-card').count()) === 0)
  t('든 것이 있으면 그림이 바뀜', empty === 'false' && (await filled()) === 'true')
  t('밖에는 폴더만 보임', (await tiles.count()) === 0 && (await folder('여름 시술').count()) === 1)
  const field = page.locator('.side-search')
  const width = () => field.evaluate(e => e.offsetWidth)
  const closed = await width()
  await button('검색')
  await page.keyboard.type('ㅇㄹ')
  const typed = await page.getByRole('textbox', { name: '작업 찾기' }).inputValue()
  t('열리는 도중에 써도 쓴 차례대로 들어감', typed === 'ㅇㄹ', typed)
  await page.getByRole('textbox', { name: '작업 찾기' }).fill('')
  await wait(400)
  t('검색을 누르면 칸이 펼쳐짐', closed < 40 && (await width()) > 200, [closed, await width()])
  t('누른 자리에 생긴 닫기의 이름은 뜨지 않음', (await page.locator('.tip').count()) === 0)
  t('나머지 메뉴가 접힘', !(await page.getByRole('button', { name: '거래처 설정' }).isVisible()))
  await page.keyboard.type('제목 없음')
  t('찾으면 폴더 안의 작업도 보임', (await tiles.count()) === 1)
  await page.keyboard.press('Escape')
  await wait(400)
  t('Esc로 비우고 접음', (await width()) === closed && (await folder('여름 시술').count()) === 1)
  const face = folder('여름 시술').locator('.open')
  await face.click()
  t(
    '한 번 누르면 고르기만 함',
    (await face.getAttribute('aria-pressed')) === 'true' && (await page.locator('.folder-art').count()) === 1
  )
  await page.locator('.shelf h2').first().click()
  t('빈 곳을 누르면 풀림', (await face.getAttribute('aria-pressed')) === 'false')
  await face.dblclick()
  await drag(blog)
  await button('뒤로')
  t('블로그로 끌면 꺼냄', (await inside()) === 0)
  await drag(listed('여름 시술'))
  t('왼쪽 목록의 폴더로 끌어도 넣음', (await inside()) === 1)
  await listed('여름 시술').click()
  t('왼쪽 목록에서 폴더를 엶', (await name.inputValue()) === '여름 시술' && (await tiles.count()) === 1)
  const find = page.getByRole('textbox', { name: '작업 찾기' })
  await button('검색')
  await find.fill('여름')
  t('폴더 안에서 찾아도 거래처 전체에서 찾음', (await folder('여름 시술').count()) === 1 && (await tiles.count()) === 0)
  for (const [word, count] of [
    ['ㅇㄹㅅㅅ', 1],
    ['ㄽ', 1],
    ['열ㅅ', 1],
    ['여름ㅅ', 1],
    ['ㅇㅅㄹ', 0]
  ]) {
    await find.fill(word)
    t(`초성이나 쓰던 글자로 찾음: ${word}`, (await folder('여름 시술').count()) === count)
  }
  await wait(400)
  t('맞지 않는 폴더는 왼쪽 목록에서 사라짐', !(await listed('여름 시술').isVisible()))
  await page.keyboard.press('Escape')
  await button('거래처 설정')
  await button('검색')
  await page.locator('.shelf').waitFor()
  await page.keyboard.type('제목')
  t('설정에서 찾으면 블로그가 열리고 쓴 대로 찾음', (await find.inputValue()) === '제목' && (await tiles.count()) === 1)
  await wait(400)
  const rows = await list.locator('button:visible > span').allInnerTexts()
  t('찾은 작업이 든 폴더 아래에 보임', rows.join() === '여름 시술,제목 없음', rows)
  await find.fill('')
  await listed('여름 시술').click()
  t('폴더를 열면 찾던 말이 지워짐', (await find.inputValue()) === '' && (await name.count()) === 1)
  await wait(400)
  await drag(blog)
  await blog.click()
  t('블로그를 누르면 폴더 밖으로', (await folder('여름 시술').count()) === 1 && (await inside()) === 0)
  await button('검색')
  await find.fill('제목')
  await wait(400)
  const found = list.getByRole('button', { name: '제목 없음' })
  t('폴더 밖의 작업은 폴더 없이 보임', (await found.count()) === 1 && !(await listed('여름 시술').isVisible()))
  await found.click()
  await page.locator('.window').waitFor()
  t('왼쪽에서 찾은 작업을 엶', (await tiles.count()) === 1)
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await button('검색 닫기')
  await wait(400)
  await button('폴더 접기')
  t('폴더 목록을 접음', (await list.count()) === 0)
  await folder('여름 시술').locator('.open').dblclick()
  const shown = await listed('여름 시술').getAttribute('aria-pressed')
  t('폴더를 열면 왼쪽 목록이 펼쳐지고 그 폴더가 골라짐', shown === 'true', shown)
  await button('뒤로')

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

  const order = async () => (await list.locator('button > span').allInnerTexts()).join()
  await button('즐겨찾기')
  t('즐겨찾는 폴더는 목록의 앞에', (await order()) === '새 폴더,여름 시술', await order())
  await button('즐겨찾기 해제')
  t('즐겨찾기를 풀면 만든 차례로', (await order()) === '여름 시술,새 폴더', await order())
  await button('뒤로')
  const star = async item => {
    await folder('새 폴더').locator('.open').click({ button: 'right' })
    await page.getByRole('menuitem', { name: item, exact: true }).click()
    await page.locator('.menu').waitFor({ state: 'detached' })
  }
  await star('즐겨찾기')
  const starred = await order()
  await star('즐겨찾기 해제')
  t('오른쪽 클릭으로 넣고 뺌', starred === '새 폴더,여름 시술' && (await order()) === '여름 시술,새 폴더')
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

  // 고른 거래처에 만들고, 다른 거래처의 폴더는 목록에 없다
  await page.evaluate(async () => {
    await B.addClient()
    location.hash = '#/'
  })
  await button('새 작업')
  await page.getByRole('menuitem', { name: '새 폴더', exact: true }).click()
  await name.waitFor()
  t(
    '고른 거래처에 폴더를 만듦',
    await page.evaluate(() => B.library().folders.at(-1).clientId === B.library().clients[1].id)
  )
  t('그 거래처의 폴더만 목록에 있음', (await order()) === '새 폴더', await order())
}
