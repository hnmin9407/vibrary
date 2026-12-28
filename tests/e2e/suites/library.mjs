/** 보관함: 작업 만들기, 찾기, 복제, 지우기, 제목, 예전 작업 옮기기 */
export default async ({ tab, page, t, wait, ready, button }) => {
  const tiles = () => page.locator('.work-tile')
  const titles = () => page.locator('.work-tile b').allTextContents()
  const menu = async (tile, name) => {
    await button('더 보기', tile)
    await page.getByRole('menuitem', { name, exact: true }).click()
  }
  const toShelf = async () => {
    await button('작업 닫기')
    await page.locator('.window').waitFor({ state: 'detached' })
  }
  const title = page.getByRole('textbox', { name: '제목', exact: true })
  t('안내 글은 제목이 되지 않음', (await title.inputValue()) === '제목 없음')
  await title.fill('홍조 1편')
  await title.press('Enter')
  await toShelf()
  t('쓴 제목이 보관함에 보임', (await titles()).join() === '홍조 1편', await titles())
  await tiles().first().locator('.cover .page, .cover .slide-frame').first().waitFor()
  t('첫 슬라이드가 그려짐', (await tiles().first().locator('.cover').textContent()).includes('제목을 입력해 주세요'))

  t('썸네일에 비율 표시', (await tiles().first().locator('.mat em').textContent()) === '1:1')
  const boxes = await page.evaluate(() => {
    const [mat, cover] = ['.mat', '.cover'].map(name => document.querySelector(`.work-tile ${name}`))
    cover.style.setProperty('--ratio', 0.75)
    return [mat, cover].map(el => el.getBoundingClientRect()).map(({ width, height }) => [width, height])
  })
  const [[side, tall], [w, h]] = boxes
  t(
    '세로로 긴 슬라이드도 1:1 칸에 전체가 보임',
    side === tall && Math.abs(h - side) < 0.5 && Math.abs(w / h - 0.75) < 0.01,
    boxes
  )

  await menu(tiles().first(), '복제')
  await wait(200)
  t('복제', (await titles()).toSorted().join() === '홍조 1편,홍조 1편 복사본', await titles())
  const find = page.getByRole('textbox', { name: '작업 찾기' })
  await button('검색')
  await find.fill('복사')
  t('제목으로 찾기', (await titles()).join() === '홍조 1편 복사본')
  await button('더 보기', tiles().first())
  const remove = page.getByRole('menuitem', { name: '지우기' })
  const tip = page.locator('.tip[data-alert]')
  await remove.dblclick()
  t('한 번 더 눌러야 함', (await tip.innerText()) === '한 번 더 누르면 삭제됩니다')
  t('툴팁은 누른 단추 위에', (await tip.getAttribute('data-side')) === 'above')
  const hole = await page.locator('.spotlight').boundingBox()
  t('누른 단추만 밝게 남김', JSON.stringify(hole) === JSON.stringify(await remove.boundingBox()), hole)
  await page.getByRole('menuitem', { name: '복제' }).hover()
  const fading = page.locator('.again.leaving')
  t('벗어나면 서서히 사라짐', (await fading.count()) === 1)
  await wait(500)
  t('다 사라지면 남지 않음', (await page.locator('.again').count()) === 0)
  await remove.click()
  await page.keyboard.press('Escape')
  await wait(500)
  t('메뉴도 다 사라지면 남지 않음', (await page.locator('.menu').count()) === 0)
  t('지우기를 취소하면 그대로', (await tiles().count()) === 1)
  await menu(tiles().first(), '지우기')
  await wait(600)
  await remove.click()
  await wait(200)
  await find.fill('')
  t('지우기', (await titles()).join() === '홍조 1편', await titles())

  // 새 작업을 만들어도 뒤의 보관함은 움직이지 않는다
  const before = await tiles().count()
  await page.evaluate(() => {
    window.most = 0
    new MutationObserver(() => {
      if (!document.querySelector('.window')) window.most = document.querySelectorAll('.work-tile').length
    }).observe(document.body, { childList: true, subtree: true })
  })
  await button('새 작업')
  await page.getByRole('menuitem', { name: '새 작업', exact: true }).click()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t(
    '창이 떠 있는 동안 보관함은 그대로',
    (await page.evaluate(() => window.most)) <= before && (await tiles().count()) === before
  )
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  t('닫으면 새 작업이 보임', (await tiles().count()) === before + 1)
  await page.evaluate(() => B.removeWork(B.library().works.at(-1).id))

  // 편집 창은 보관함 위에 뜬다
  await tiles().first().locator('.open').dblclick()
  await tab('작업', '이미지')
  await ready()
  const covered = () => page.evaluate(() => !!document.querySelector('.library')?.inert)
  t('창 뒤의 보관함은 누를 수 없음', await covered())
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  t('닫으면 보관함만 남음', !(await covered()))

  // 막 바꾼 글도 보관함에 다녀오면 그대로
  await tiles().first().locator('.open').dblclick()
  await tab('작업', '이미지')
  await ready()
  await page.evaluate(() => A.applyLayout('causes'))
  await toShelf()
  await tiles().first().locator('.open').dblclick()
  await tab('작업', '이미지')
  await ready()
  t(
    '바로 나가도 저장됨',
    await page.evaluate(() => S.slide().layout.id === 'causes'),
    await page.evaluate(() => S.slide().layout)
  )
  await page.reload()
  await ready()
  t('새로 고쳐도 같은 작업', (await title.inputValue()) === '홍조 1편')
  await title.fill('')
  await title.press('Enter')
  t('제목을 비우면 첫 슬라이드를 따름', (await title.inputValue()) !== '홍조 1편')

  // 고른 거래처의 것만 보인다
  await page.evaluate(() => B.addClient())
  await button('보관함')
  const choose = async name => {
    await button('거래처 고르기')
    await page.getByRole('menuitem', { name, exact: true }).click()
  }
  const second = await tiles().count()
  await choose('거래처 1')
  t('고른 거래처의 작업만 보임', second === 0 && (await tiles().count()) === 1, second)
  await choose('거래처 2')
  await button('새 작업')
  await page.getByRole('menuitem', { name: '새 작업', exact: true }).click()
  await page.locator('.writer .paper').waitFor()
  t('고른 거래처의 작업', (await page.locator('.here').textContent()).includes('거래처 2'))

  await toShelf()
  await page.reload()
  await tiles().first().waitFor()
  const switcher = page.getByRole('button', { name: '거래처 고르기' })
  t('새로 고쳐도 고른 거래처', (await switcher.innerText()).includes('거래처 2'))
  await tiles().first().locator('.open').dblclick()
  await tab('작업', '이미지')
  await button('직접 만들기')
  await ready()

  // 보관함이 없던 때의 작업
  const old = await page.evaluate(async () => {
    const doc = structuredClone(S.get().doc)
    doc.theme.point = '#aa3355'
    const db = await new Promise(resolve => {
      const request = indexedDB.open('blog-studio')
      request.onsuccess = () => resolve(request.result)
    })
    const work = db.transaction('kv', 'readwrite')
    work.objectStore('kv').put(doc, 'draft')
    await new Promise(resolve => (work.oncomplete = resolve))
    db.close()
    return JSON.stringify(doc.slides)
  })
  await page.reload()
  await ready()
  const adopted = await page.evaluate(() => ({
    slides: JSON.stringify(S.get().doc.slides),
    house: S.get().house.theme.point,
    clients: B.library().clients.length,
    works: B.library().works.length
  }))
  t('예전 작업이 그대로 열림', adopted.slides === old)
  t('예전 작업의 디자인이 거래처의 디자인', adopted.house === '#aa3355' && adopted.clients === 3, adopted.house)
  await page.reload()
  await ready()
  t('한 번만 옮김', (await page.evaluate(() => B.library().works.length)) === adopted.works)
}
