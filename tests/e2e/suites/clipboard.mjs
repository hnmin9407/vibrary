/** 복사, 사진, 로고 */
export default async ({ page, t, wait, click, reset }) => {
  await reset("s.els.push(C.shape('rect', 300, 300, 200, 200, { id: 'a' }))")
  await click(400, 400)
  await page.keyboard.press('Control+c')
  await page.keyboard.press('Control+v')
  t(
    '복사·붙여넣기',
    (await page.evaluate(() =>
      S.slide()
        .els.map(e => e.x)
        .join()
    )) === '300,324'
  )
  await page.keyboard.press('Control+x')
  t('잘라내기', (await page.evaluate(() => S.slide().els.length)) === 1)
  await page.evaluate(() => S.addSlide(L.layoutSlide(L.BLANK, {}, S.envOf(S.get().doc))))
  await page.keyboard.press('Control+v')
  t(
    '다른 슬라이드에 같은 자리로',
    (await page.evaluate(() =>
      S.slide()
        .els.map(e => e.x)
        .join()
    )) === '324',
    await page.evaluate(() => S.slide().els.map(e => e.x))
  )
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 3000
    c.height = 1500
    c.getContext('2d').fillRect(0, 0, 3000, 1500)
    return c.toDataURL('image/png').split(',')[1]
  })
  const file = { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
  const choose = async n => {
    const w = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: n, exact: true }).click()
    await (await w).setFiles(file)
    await wait(500)
  }
  await reset('')
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await choose('사진')
  {
    const e = await page.evaluate(() => S.slide().els[0])
    t('사진 넣기', e?.w === 640 && e.h === 320 && e.src.length > 100, e?.w)
  }
  await choose('사진 바꾸기')
  t('사진 바꾸기는 새로 추가하지 않음', (await page.evaluate(() => S.slide().els.length)) === 1)
  // 한 장에만 넣는 로고는 그 레이아웃의 공통 로고와 같은 자리에 놓인다
  const logoOf = () => page.evaluate(() => (({ x, y, w, h }) => [x, y, w, h].join())(S.slide().els.find(e => e.logo)))
  for (const layout of ['cover-photo', 'end-summary', 'causes', 'about']) {
    await reset('')
    await page.evaluate(id => A.applyLayout(id), layout)
    const places = () =>
      page.evaluate(() =>
        S.slide()
          .els.filter(e => !e.logo)
          .map(e => [e.slot, e.x, e.y].join())
          .join(' ')
      )
    const before = await places()
    await choose('로고')
    const own = await logoOf()
    t(`${layout}: 내용이 로고 자리를 비켜 줌`, (await places()) !== before)
    await page.keyboard.press('Delete')
    await wait(100)
    t(
      `${layout}: 로고를 지우면 내용이 돌아옴`,
      (await places()) === before && !(await page.evaluate(() => S.slide().layout.logo))
    )
    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+z')
    const logo = await page.evaluate(() => S.slide().els.some(e => e.logo))
    await page.evaluate(src => A.setTheme({ logo: { src, w: 800, h: 400 } }), `data:image/png;base64,${png}`)
    t(`${layout}: 넣은 로고와 공통 로고가 같은 자리`, !logo && own === (await logoOf()), [own, await logoOf()])
    await page.evaluate(() => A.setTheme({ logo: null }))
  }
}
