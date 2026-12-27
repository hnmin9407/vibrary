/** 카드 목록 */
export default async ({ page, t, near, sel, el, box, click, drag, none, reset }) => {
  const L = `const c = C.cardList({ x: 72, y: 300, w: 936, cols: 2, cellH: 220, items: [1,2,3,4].map(i => ({ icon: 'Check', title: '항목 ' + i, body: '설명 ' + i })) }); s.els.push(...c.els); s.groups = c.groups`
  await reset(L)
  const list = () =>
    page.evaluate(() => {
      const g = Object.values(S.slide().groups).find(g => g.list)
      return g && { id: g.id, ...g.list, cells: g.list.items.map(i => U.unitBounds(S.slide(), i, S.measure)) }
    })
  let l = await list()
  const even = l =>
    l.cells.every(
      (c, i) =>
        near(c.x, l.x + (i % l.cols) * (l.cells[0].w + l.gap)) &&
        near(c.y, l.y + Math.floor(i / l.cols) * (l.cells[0].h + l.gap)) &&
        c.y + c.h <= 1080
    )
  await click(l.cells[0].x + 400, l.cells[0].y + 200)
  t('카드 바탕을 누르면 카드 전체', (await sel()).join() === l.items[0], await sel())
  await page.getByRole('button', { name: '항목 추가', exact: true }).click()
  l = await list()
  t('추가하면 5개, 간격 자동', l.cells.length === 5 && even(l), l.cells)
  await page.evaluate(i => S.select([i]), l.items[1])
  await page.keyboard.press('Delete')
  l = await list()
  t('지우면 4개, 빈자리 메움', l.cells.length === 4 && even(l), l.cells)
  await page.keyboard.press('Control+z')
  t('카드 지우기도 한 번에 되돌림', (await list()).cells.length === 5)
  l = await list()
  await none()
  await click(l.cells[1].x + 160, l.cells[1].y + 52)
  {
    const s = await sel()
    t('카드 안의 글자는 바로 선택', s.length === 1 && (await el(s[0]))?.type === 'text', s)
  }
  await page.evaluate(i => S.select([i]), l.items[0])
  await drag(l.cells[0].x + 400, l.cells[0].y + 200, l.cells[0].x + 440, l.cells[0].y + 160, 'Control')
  t('카드 하나를 자유롭게 옮김', near((await box(l.items[0])).x, l.cells[0].x + 40, 2))
  await page.keyboard.press('Control+z')
  await page.evaluate(i => S.select([i], true), l.id)
  await page.getByRole('button', { name: '3', exact: true }).click()
  l = await list()
  t('한 줄 3개', l.cols === 3 && even(l), l.cells)
  await page.evaluate(i => S.select([i], true), l.id)
  await page.getByRole('button', { name: '목록 풀기' }).click()
  t('목록을 풀면 하나씩', !(await list()) && (await page.evaluate(() => S.slide().els.every(e => !e.gid && !e.role))))
  await page.keyboard.press('Control+z')
  t('목록 풀기 되돌리기', !!(await list()))
  for (let i = 0; i < 20; i++) await page.evaluate(i => A.addItem(i), l.id)
  l = await list()
  t('자리가 없으면 더 넣지 않음', even(l), l.cells.at(-1))
}
