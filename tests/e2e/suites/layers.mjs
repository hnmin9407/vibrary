/** 레이어 목록: 끌어서 순서 바꾸기, 묶음 펼치기, 잠그기 */
const MAKE = `const c = C.cardList({ x: 72, y: 500, w: 936, cols: 2, cellH: 150, items: [1, 2, 3].map(i => ({ icon: 'Check', title: '제목 ' + i, body: '설명' })) })
  s.els.push(C.text('글', 100, 100, { id: 'a' }), C.shape('rect', 300, 100, 100, 100, { id: 'b' }), C.shape('ellipse', 500, 100, 100, 100, { id: 'c' }), ...c.els)
  s.groups = c.groups`

export default async ({ page, t, reset, button, el, sel, wait, at }) => {
  await reset(MAKE)
  const layer = name => page.locator('.layer', { has: page.getByRole('button', { name, exact: true }) })
  const names = () => page.locator('.layers .name').allTextContents()
  /** where: 놓을 줄의 위쪽 끝(0)에서 아래쪽 끝(1)까지 */
  const drag = async (from, to, where) => {
    const { height } = await layer(to).boundingBox()
    await layer(from).dragTo(layer(to), { targetPosition: { x: 80, y: height * where } })
    await wait(60)
  }
  const order = () =>
    page.evaluate(() =>
      S.slide()
        .els.filter(e => !e.gid)
        .map(e => e.id)
        .join('')
    )
  t('앞에 보이는 것이 위', (await names()).join() === '카드 목록,원,사각형,글', await names())
  await drag('글', '원', 0.1)
  t('위로 끌면 앞으로', (await order()) === 'bca', await order())
  await page.keyboard.press('Control+z')
  t('한 번에 되돌림', (await order()) === 'abc')
  await drag('원', '글', 0.9)
  t('아래로 끌면 뒤로', (await order()) === 'cab', await order())
  await page.evaluate(() => S.select(['a', 'b'], true))
  await drag('글', '원', 0.9)
  t('여러 개를 함께 끌기', (await order()) === 'abc', await order())

  await button('펼치기')
  t(
    '묶음 펼치기',
    (await names()).slice(1, 4).join() === '카드 1 · 제목 1,카드 2 · 제목 2,카드 3 · 제목 3',
    await names()
  )
  await drag('카드 1 · 제목 1', '카드 3 · 제목 3', 0.9)
  t(
    '카드 순서 바꾸기',
    (await names()).slice(1, 4).join() === '카드 1 · 제목 2,카드 2 · 제목 3,카드 3 · 제목 1',
    await names()
  )
  const before = await names()
  await drag('카드 1 · 제목 2', '사각형', 0.9)
  t('다른 묶음으로는 옮기지 않음', (await names()).join() === before.join(), await names())
  await button('모두 접기')
  t('모두 접기', (await names()).length === 4, await names())

  await layer('원').hover()
  t('올린 요소를 슬라이드에 표시', await page.locator('.hov').isVisible())
  await layer('사각형').hover()
  await layer('사각형').getByRole('button', { name: '잠그기' }).click()
  t('잠그기', (await el('b')).locked === true)
  await page.mouse.move(700, 500)
  await wait(400)
  const flagWidth = (name, label) =>
    layer(name)
      .getByRole('button', { name: label })
      .evaluate(e => e.clientWidth)
  const flags = [await flagWidth('사각형', '잠금 풀기'), await flagWidth('원', '잠그기')]
  t('잠금이 풀린 것만 표시', flags[0] === 0 && flags[1] > 0, flags)
  await layer('원').click({ button: 'right' })
  await page.getByRole('menuitem', { name: '맨 뒤로' }).click()
  t('오른쪽 클릭 메뉴', (await sel()).join() === 'c' && (await order()) === 'cab', await order())

  // 다른 요소 위에 겹친 손잡이
  await reset(`s.els.push(
    C.shape('rect', 100, 100, 800, 800, { id: 'under' }),
    C.shape('rect', 300, 300, 200, 200, { id: 'over' })
  )`)
  await page.evaluate(() => S.select(['over']))
  const corner = await at(500, 500)
  const outlined = () => page.locator('.hov').count()
  await page.mouse.move(corner.x, corner.y)
  t('손잡이에 올리면 밑에 겹친 요소를 표시하지 않음', !(await outlined()))
  await page.mouse.down()
  await page.mouse.move(corner.x + 40, corner.y + 40, { steps: 4 })
  t('크기를 조절하는 동안에도 표시하지 않음', !(await outlined()) && (await el('over')).w > 220, await el('over'))
  await page.mouse.up()
}
