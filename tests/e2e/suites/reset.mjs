/** 패널에서 바꿀 수 있는 모든 값은 카테고리의 단추로 되돌릴 수 있다. 되돌릴 것이 없으면 단추도 없다 */
const FIELDS = [
  '.slider',
  '.stepper',
  'label.field',
  '.select',
  '.presets',
  '.seg[role=group]',
  '.toggle:not(:has-text("잠금"))',
  'button.field:not([role]):not(.sub > *)',
  '.icons'
]
/** 되돌리기 단추가 나타난 카테고리의 이름 */
const shownOn = page =>
  page.evaluate(() => [...document.querySelectorAll('.sec h3 .ib')].map(b => b.ariaLabel.replace(' 기본값으로', '')))

export const reset = async ({ page, t, wait, reset, choose, button, unfold }) => {
  const js = () => page.evaluate(() => JSON.stringify(S.get().doc))
  const shown = () => shownOn(page)

  /** 칸 하나를 다른 값으로 바꾼다. 칸의 이름을 돌려준다 */
  const change = async field => {
    const kind = await field.evaluate(e => e.className)
    const name = () => field.locator('span').first().textContent()
    if (kind.includes('slider')) {
      const slider = field.locator('input[type=range]')
      const [value, min, max] = await slider.evaluate(e => [e.value, e.min, e.max])
      await slider.fill(value === max ? min : max)
      return name()
    }
    if (kind.includes('stepper')) {
      await field.locator('button:enabled').first().click()
      return name()
    }
    if (kind.includes('toggle')) {
      await field.click()
      return name()
    }
    if (kind.includes('select') || kind.includes('presets')) {
      const combo = field.locator('[aria-haspopup=listbox]')
      await combo.click()
      await page.locator('.options:not(.leaving) [role=option][aria-selected=false]').last().click()
      return combo.evaluate(e => e.ariaLabel.replace(' 고르기', ''))
    }
    if (kind.includes('seg')) {
      await field.locator('[aria-pressed=false]').last().click()
      return field.evaluate(e => e.ariaLabel)
    }
    if (kind.includes('icons')) {
      await field.locator('button[aria-pressed=false]').last().click()
      return '아이콘'
    }
    if (await field.locator('input').count()) {
      await field.locator('input').press('ArrowUp')
      return name()
    }
    await field.click()
    await page.locator('.color-window .swatches button:not(.none)[aria-pressed=false]').last().click()
    await button('닫기')
    return field.evaluate(e => e.ariaLabel)
  }

  /** 지금 패널의 칸을 모두 바꿨다가 되돌린다 */
  const checkAll = async (label, scope = '.props') => {
    t(`${label}: 처음에는 되돌릴 것이 없음`, !(await shown()).length, await shown())
    await unfold(page.locator(scope))
    const fields = page.locator(FIELDS.map(f => `${scope} .fields ${f}`).join())
    const names = []
    for (let i = 0; i < (await fields.count()); i++) {
      const before = await js()
      const field = fields.nth(i)
      if (await field.evaluate(e => e.closest('fieldset:disabled'))) continue
      const back = field.locator('xpath=ancestor::section').locator('h3 .ib')
      const name = await change(field)
      names.push(name)
      await wait(60)
      const changed = await js()
      const ok = (await back.count()) === 1
      t(`${label} ${name}: 바꾸면 되돌리기가 나타남`, ok && changed !== before, await shown())
      if (!ok) continue
      await back.click()
      await wait(60)
      t(`${label} ${name}: 되돌리면 사라짐`, !(await shown()).length, await shown())
      await page.keyboard.press('Control+z')
      t(`${label} ${name}: 되돌리기는 한 단계`, (await js()) === changed)
      while ((await js()) !== before && (await page.evaluate(() => S.get().canUndo)))
        await page.keyboard.press('Control+z')
      t(`${label} ${name}: 실행 취소로 원래대로`, (await js()) === before)
    }
    return names
  }

  // 직접 넣은 것
  const picture = `(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 60 })
    canvas.getContext('2d').fillRect(0, 0, 60, 60)
    return canvas.toDataURL()
  })()`
  const PIECES = {
    글자: "C.text('가나다', 200, 300, { id: 'a', fs: 72, fw: 800, ls: -2, align: 'center' })",
    도형: "C.shape('rect', 200, 300, 300, 200, { id: 'a', fill: null, stroke: '#000000', sw: 4 })",
    구분선: "C.line(200, 300, 300, 0, { id: 'a' })",
    아이콘: "C.icon('Sun', 200, 300, 120, { id: 'a' })",
    사진: `C.image(200, 300, 300, 200, { id: 'a', src: ${picture}, dark: 20, shade: 'bottom', radius: 20 })`
  }
  const covered = new Set()
  for (const [name, code] of Object.entries(PIECES)) {
    await reset('')
    await page.evaluate(
      code => A.insert({ els: [new Function('C', `return ${code}`)(C)], groups: {}, unit: 'a' }),
      code
    )
    await wait(100)
    for (const n of await checkAll(name)) covered.add(n)
  }
  const wanted = ['글꼴', '굵기', '크기', '줄 간격', '글자 간격', '정렬', '글자색', '형광펜', '채우기', '테두리']
  wanted.push('X', 'Y', '너비', '높이', '진하기', '혼합', '맞춤', '스며들기', '둥근 쪽', '덮는 색', '번짐', '아이콘')
  t(
    '모든 종류의 칸을 거침',
    wanted.every(n => covered.has(n)),
    wanted.filter(n => !covered.has(n))
  )

  // 묶음과 목록
  await page.evaluate(() => {
    const { id, ...cards } = C.cardList({
      x: 97,
      y: 330,
      w: 886,
      cols: 2,
      cellH: 220,
      items: [1, 2, 3].map(n => ({ icon: 'Check', title: `${n}`, body: '글' }))
    })
    S.commit({ ...S.slide(), els: [], groups: {} })
    A.insert({ ...cards, unit: id })
  })
  await wait(100)
  await checkAll('카드 목록')
  await page.evaluate(() => S.select([Object.values(S.slide().groups).find(g => g.list).id]))
  await button('항목 추가')
  await wait(100)
  t('카드를 더해도 옮긴 것이 아님', !(await shown()).length, await shown())
  await page.evaluate(() => S.select([S.slide().els.at(-1).id], true))
  t('더한 카드 안의 글도 처음 모양', !(await shown()).length, await shown())

  // 복제한 것은 복제한 순간의 모양이 처음 값이다
  await reset('')
  await page.evaluate(() =>
    A.insert({ els: [C.shape('rect', 200, 300, 300, 200, { id: 'a' })], groups: {}, unit: 'a' })
  )
  await page.getByRole('slider', { name: '모서리' }).fill('60')
  await page.keyboard.press('Control+d')
  await wait(100)
  t(
    '복제한 것은 되돌릴 것이 없음',
    (await page.evaluate(() => S.slide().els.length)) === 2 && !(await shown()).length,
    await shown()
  )

  // 비율을 바꿔 자리가 옮겨진 것은 되돌릴 것이 아니다
  await page.evaluate(() => A.setRatio(CONFIG.RATIOS[1]))
  await wait(100)
  t('비율을 바꿔도 되돌릴 것이 없음', !(await shown()).length, await shown())

  // 여럿을 되돌리면 저마다의 처음 값으로
  await reset('')
  await page.evaluate(() => {
    A.insert({ els: [C.text('가', 200, 300, { id: 'a', fs: 72 })], groups: {}, unit: 'a' })
    A.insert({ els: [C.text('나', 200, 600, { id: 'b', fs: 32 })], groups: {}, unit: 'b' })
    S.select(['a', 'b'])
  })
  await wait(100)
  await choose('굵기', '800')
  const size = page.getByRole('textbox', { name: '크기' })
  await size.fill('50')
  await size.press('Enter')
  await button('글꼴 기본값으로')
  const sizes = await page.evaluate(() => S.slide().els.map(e => `${e.fs} ${e.fw}`))
  t('저마다의 처음 크기로', sizes.map(v => v.split(' ')[0]).join() === '72,32' && !sizes.join().includes('800'), sizes)

  // 슬라이드와 공통 설정
  await reset('')
  await page.evaluate(() => A.applyLayout('causes'))
  await page.evaluate(
    src => S.commit({ ...S.slide(), bgPhoto: { src, opacity: 100, blur: 0, blend: 'normal' } }),
    await page.evaluate(picture)
  )
  await page.evaluate(() => S.select([]))
  await checkAll('슬라이드', '.props')
  await button('공통')
  await checkAll('공통', '.editor .left')
}

export const resetLayouts = async ({ page, t, reset }) => {
  await reset('')
  // 아이콘은 카드를 따라 옮겨 다녀도 처음 것을 기억한다
  await page.evaluate(() => A.applyLayout('causes'))
  const icons = () =>
    page.evaluate(() =>
      L.layoutList(S.slide()).list.items.map(g => S.slide().els.find(e => e.gid === g && e.slot === 'item.icon'))
    )
  const [first] = await icons()
  await page.evaluate(id => S.select([id], true), first.id)
  await page.locator('.icons').getByRole('button', { name: 'Check', exact: true }).click()
  await page.evaluate(g => A.moveItem(g, 1), first.gid)
  await page.evaluate(id => S.select([id], true), (await icons())[1].id)
  await page.getByRole('button', { name: '모양 기본값으로' }).click()
  t(
    '순서를 바꾼 카드의 아이콘도 처음 것으로',
    (await icons())[1].icon === first.icon,
    (await icons()).map(e => e.icon)
  )

  const wrong = []
  for (const id of await page.evaluate(() => L.LAYOUTS.map(l => l.id))) {
    await page.evaluate(id => A.applyLayout(id), id)
    await page.evaluate(() =>
      A.flag(
        S.slide().els.map(e => e.id),
        { locked: false }
      )
    )
    for (const el of await page.evaluate(() => S.slide().els.map(e => e.id))) {
      await page.evaluate(id => (S.select([id], true), new Promise(requestAnimationFrame)), el)
      const names = await shownOn(page)
      if (names.length)
        wrong.push(`${id} ${await page.evaluate(id => S.slide().els.find(e => e.id === id).slot, el)}: ${names}`)
    }
  }
  t('레이아웃의 처음 모양은 되돌릴 것이 없음', !wrong.length, wrong)
}
