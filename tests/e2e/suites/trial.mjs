/** 고르기 전에 색을 슬라이드에 미리 보이기: 벗어나면 원래대로, 고른 것만 기록에 남는다 */
export default async ({ page, t, el, reset, dbl, button, wait, choose, left }) => {
  const js = () => page.evaluate(() => JSON.stringify(S.get().doc))
  const saved = () => page.evaluate(() => JSON.stringify(S.snapshot()))
  const css = (selector, name) =>
    page.evaluate(([s, n]) => getComputedStyle(document.querySelector(s))[n], [selector, name])
  const swatch = name => page.getByRole('button', { name, exact: true })
  const away = () => page.locator('.color-window h3').hover()
  const RED = 'rgb(214, 69, 69)'

  /** 색 칸 하나를 열어 가리키고, 벗어나고, 고르고, 되돌린다 */
  const check = async (label, seen) => {
    const [before, looks] = [await js(), await seen()]
    await button(label)
    await swatch(`${label} #D64545`).hover()
    t(`${label}: 올리면 바로 보임`, (await seen()) === RED, await seen())
    t(`${label}: 미리 보는 것은 저장하지 않음`, (await saved()) === before)
    await away()
    t(`${label}: 벗어나면 원래대로`, (await js()) === before && (await seen()) === looks, await seen())
    await swatch(`${label} #D64545`).hover()
    await page.keyboard.press('Escape')
    t(`${label}: 닫으면 원래대로`, (await js()) === before)
    await button(label)
    await swatch(`${label} #D64545`).click()
    await away()
    t(`${label}: 고르면 남음`, (await seen()) === RED)
    await button('닫기')
    await page.keyboard.press('Control+z')
    t(`${label}: 되돌리기 한 단계`, (await js()) === before)
  }

  await reset(`s.els.push(
    C.shape('rect', 300, 300, 200, 200, { id: 'a', stroke: '#000000', sw: 7 }),
    C.text('가나다라 마바사', 200, 700, { id: 'b', fs: 60 }))`)
  await check('바탕색', () => css('[data-slide] .ground', 'backgroundColor'))
  await page.evaluate(() => S.select(['a']))
  await check('채우기', () => css('[data-el="a"] .fill', 'backgroundColor'))
  await check('테두리', () => css('[data-el="a"] .fill', 'borderTopColor'))
  await button('테두리')
  await swatch('테두리 테두리 없음').hover()
  await swatch('테두리 #D64545').click()
  t('없음을 거쳐도 굵기는 그대로', (await el('a')).sw === 7, (await el('a')).sw)
  await button('닫기')
  await page.evaluate(() => S.select(['b']))
  await check('글자색', () => css('[data-el="b"] span', 'color'))

  // 글자 칸의 목록
  for (const [label, key, value] of [
    ['크기', 'fs', 96],
    ['줄 간격', 'lh', 1.8],
    ['글자 간격', 'ls', -3]
  ]) {
    const before = await js()
    const option = page.locator(`.options:not(.leaving) [role=option][data-value="${value}"]`)
    await button(`${label} 고르기`)
    await option.hover()
    t(`${label}: 가리키면 바로 보임`, (await el('b'))[key] === value && (await saved()) === before, await el('b'))
    await page.keyboard.press('Escape')
    t(`${label}: 닫으면 원래대로`, (await js()) === before)
    await button(`${label} 고르기`)
    await option.click()
    const written = await page.getByRole('textbox', { name: label, exact: true }).inputValue()
    t(`${label}: 고르면 칸에도 보임`, (await el('b'))[key] === value && parseFloat(written) === value, written)
    await page.keyboard.press('Control+z')
    t(`${label}: 고른 것도 되돌리기 한 단계`, (await js()) === before)
  }

  // 끄는 동안
  const drag = async (selector, during) => {
    const r = await page.locator(selector).boundingBox()
    await page.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.2, { steps: 4 })
    await during()
    await page.mouse.up()
  }

  // 고른 글자만
  await dbl(300, 740)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  const editor = () => page.locator('[data-editing]').innerHTML()
  const picked = () => page.evaluate(() => getSelection().toString())
  const plain = await editor()
  const kept = await saved()
  await button('글자색')
  await swatch('글자색 #D64545').hover()
  t(
    '고른 글자에만 바로 보임',
    /^<span style="color: ?(#d64545|rgb\(214, 69, 69\));?">가나다<\/span>라/.test(await editor()),
    await editor()
  )
  t('미리 보는 동안 고른 글자 유지', (await picked()) === '가나다')
  t('고른 글자의 미리 보기도 저장하지 않음', (await saved()) === kept)
  await away()
  t('벗어나면 글도 원래대로', (await editor()) === plain && (await picked()) === '가나다', await editor())
  await drag('.shades', async () => {
    t('끄는 동안에도 바로 보임', (await editor()).startsWith('<span style="color'), await editor())
    t('끄는 동안에도 고른 글자 유지', (await picked()) === '가나다')
  })
  await button('글자색')
  await button('형광펜')
  await swatch('형광펜 #CFE8DC').hover()
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await wait(50)
  t(
    '미리 보는 중에 글을 쳐도 그 색은 남지 않음',
    !(await editor()).includes('background') && (await editor()).endsWith('!')
  )
  await button('형광펜')

  // 글을 고치던 중에 전체 색을 가리켜도 쓰던 글이 남는다
  await button('공통')
  await button('메인색', left)
  await swatch('메인색 #B5476A').hover()
  t('메인색도 바로 보임', (await page.evaluate(() => S.get().doc.theme.main)) === '#b5476a')
  t('메인색 미리 보기는 저장하지 않음', !(await saved()).includes('#b5476a') && (await saved()).includes('!'))
  await page.locator('.color-window h3').hover()
  await page.keyboard.press('Escape')
  await page.evaluate(() => S.select([]))
  t('쓰던 글은 그대로', (await el('b')).html.endsWith('!'), (await el('b')).html)

  // 글꼴과 굵기
  await reset("s.els.push(C.text('가나다라', 200, 700, { id: 'b', fs: 60, fw: 400 }))")
  await page.evaluate(() => S.select(['b']))
  const option = value => page.locator(`.options:not(.leaving) [role=option][data-value="${value}"]`)
  const open = label => page.getByRole('combobox', { name: label, exact: true }).click()
  const before = await js()
  for (const [label, value, name] of [
    ['글꼴', 'Maplestory', 'fontFamily'],
    ['굵기', '800', 'fontWeight']
  ]) {
    const look = () => css('[data-el="b"] span', name)
    const plain = await look()
    await open(label)
    await option(value).hover()
    await page
      .waitForFunction(
        ([n, v]) => getComputedStyle(document.querySelector('[data-el="b"] span'))[n].includes(v),
        [name, value]
      )
      .catch(() => {})
    t(`${label}: 올리면 바로 보임`, (await look()).includes(value), await look())
    t(`${label}: 미리 보는 것은 저장하지 않음`, (await saved()) === before)
    await page.keyboard.press('Escape')
    t(`${label}: 닫으면 원래대로`, (await js()) === before && (await look()) === plain)
    await choose(label, value)
    t(`${label}: 고르면 남음`, (await look()).includes(value))
    await page.keyboard.press('Control+z')
    t(`${label}: 되돌리기 한 단계`, (await js()) === before)
  }
  await open('글꼴')
  await option('Maplestory').hover()
  await page.keyboard.press('Escape')
  await wait(300)
  t('글꼴이 늦게 와도 닫은 뒤에는 바뀌지 않음', (await js()) === before)

  // 전체 글꼴
  await page.evaluate(() => S.select([]))
  await button('공통')
  await left.getByRole('combobox', { name: '제목 글꼴', exact: true }).click()
  await option('Maplestory').hover()
  const themed = await page
    .waitForFunction(() => S.get().doc.theme.titleFont === 'Maplestory')
    .then(() => true)
    .catch(() => false)
  t('제목 글꼴도 바로 보임', themed)
  t('제목 글꼴 미리 보기는 저장하지 않음', (await saved()) === before)
  await page.keyboard.press('Escape')
  t('제목 글꼴도 닫으면 원래대로', (await js()) === before)

  // 미리 보던 값을 고르면 원래 값을 거치지 않고 그대로 남는다
  await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 40 })
    await openStarter()
    await A.setTheme({ logo: { src: canvas.toDataURL(), w: 200, h: 40 }, logoStyle: { scale: 50 } })
  })
  // 글꼴을 확인하는 데 시간이 걸려도 마찬가지다
  await page.evaluate(() => {
    const load = document.fonts.load.bind(document.fonts)
    document.fonts.load = async (...args) => {
      await new Promise(done => setTimeout(done, 100))
      return load(...args)
    }
  })
  const logo = () => S.slide().els.find(e => e.slot === 'logo').w
  for (const [label, value, open, seen] of [
    ['로고 크기', 100, () => button('크기 고르기', left), logo],
    [
      '제목 글꼴',
      'Maplestory',
      () => left.getByRole('combobox', { name: '제목 글꼴', exact: true }).click(),
      () => S.get().doc.theme.titleFont
    ]
  ]) {
    const start = await page.evaluate(seen)
    await open()
    await option(value).hover()
    await page.waitForFunction(`(${seen})() !== ${JSON.stringify(start)}`)
    await wait(600)
    await page.evaluate(`(() => {
      window.frames = []
      const watch = () => window.frames.push((${seen})()) < 40 && requestAnimationFrame(watch)
      watch()
    })()`)
    await option(value).click()
    const frames = await page
      .waitForFunction(() => window.frames.length >= 40 && window.frames)
      .then(h => h.jsonValue())
    t(`${label}: 고를 때 원래 값을 거치지 않음`, !frames.includes(start), frames)
  }
}
