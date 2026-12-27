/** 오른쪽 패널의 조절 막대: 되돌리기는 카테고리마다 하나. 사진은 칸 가운데에 붙는다 */
export default async ({ page, t, wait, at, reset, near, unfold }) => {
  const slider = name => page.getByRole('slider', { name, exact: true })
  /** 막대가 든 카테고리의 되돌리기 */
  const back = name => page.locator('.sec', { has: slider(name) }).locator('h3 .ib')
  const pick = name => page.getByRole('button', { name: `${name} 고르기`, exact: true })
  const js = () => page.evaluate(() => JSON.stringify(S.slide()))

  /** 막대를 모두 움직였다가 하나씩 되돌린다 */
  const checkAll = async label => {
    const number = name => page.locator('.slider').getByRole('textbox', { name, exact: true })
    await unfold()
    const names = await page.locator('.slider input[type=range]:enabled').evaluateAll(all => all.map(e => e.ariaLabel))
    for (const name of names) {
      const start = await slider(name).inputValue()
      const before = await js()
      t(`${label} ${name}: 처음에는 되돌릴 것이 없음`, !(await back(name).count()))
      const [min, max] = await slider(name).evaluate(e => [e.min, e.max])
      await slider(name).fill(start === max ? min : max)
      await back(name).click()
      t(`${label} ${name}: 기본값으로`, (await slider(name).inputValue()) === start, start)
      await page.keyboard.press('Control+z')
      t(`${label} ${name}: 되돌리기는 한 단계`, (await slider(name).inputValue()) !== start)
      await page.keyboard.press('Control+z')
      t(`${label} ${name}: 원래대로`, (await js()) === before)

      const written = String(Number(start) + (start === max ? -1 : 1))
      await number(name).fill(written)
      await number(name).press('Enter')
      t(`${label} ${name}: 숫자를 써서 바꿈`, parseFloat(await number(name).inputValue()) === Number(written))
      t(`${label} ${name}: 쓴 값이 적용됨`, (await js()) !== before)
      await page.keyboard.press('Control+z')
      t(`${label} ${name}: 쓴 것도 한 단계로 되돌림`, (await js()) === before)
      await number(name).fill('99999')
      await number(name).press('Enter')
      t(`${label} ${name}: 넘치는 숫자는 가장 큰 값`, parseFloat(await number(name).inputValue()) === Number(max))
      if (start !== max) await page.keyboard.press('Control+z')
      await pick(name).click()
      const other = page.locator('.options:not(.leaving) [role=option][aria-selected=false]').first()
      const wanted = await other.getAttribute('data-value')
      await other.hover()
      t(`${label} ${name}: 가리키면 미리 보임`, (await slider(name).inputValue()) === wanted, wanted)
      await other.click()
      t(`${label} ${name}: 목록에서 고름`, (await slider(name).inputValue()) === wanted && (await js()) !== before)
      await page.keyboard.press('Control+z')
      t(`${label} ${name}: 고른 것도 한 단계`, (await js()) === before)
      await number(name).fill('글자')
      await number(name).press('Enter')
      t(`${label} ${name}: 숫자가 아니면 그대로`, (await js()) === before)
    }
    return names
  }

  await reset('')
  await page.evaluate(() => {
    const els = [
      C.line(100, 100, 300, 0, { id: 'line' }),
      C.icon('Check', 100, 200, 120, { id: 'icon' }),
      C.shape('rect', 100, 400, 200, 200, { id: 'shape', stroke: '#000', sw: 4 }),
      C.image(500, 400, 400, 300, { id: 'image' })
    ]
    for (const el of els) A.insert({ els: [el], groups: {}, unit: el.id })
  })
  for (const id of ['line', 'icon', 'shape', 'image']) {
    await page.evaluate(u => S.select([u], true), id)
    await checkAll(id)
  }

  // 둥근 쪽: 고른 방향의 두 모서리만 둥글다
  const ROUND = { 전체: '1111', 왼쪽: '1001', 오른쪽: '0110', 위: '1100', 아래: '0011' }
  for (const [id, body] of [
    ['shape', '.fill'],
    ['image', '.photo']
  ]) {
    await page.evaluate(u => S.select([u], true), id)
    await slider('모서리').fill('40')
    const sides = page.getByRole('group', { name: '둥근 쪽', exact: true })
    const corners = () =>
      page.locator(`[data-slide] [data-el="${id}"] ${body}`).evaluate(e => {
        const s = getComputedStyle(e)
        const all = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]
        return all.map(r => (r === '40px' ? 1 : 0)).join('')
      })
    for (const [name, want] of Object.entries(ROUND).toReversed()) {
      await sides.getByRole('button', { name, exact: true }).click()
      t(`${id} 둥근 쪽 ${name}`, (await corners()) === want, await corners())
    }
    await sides.getByRole('button', { name: '왼쪽', exact: true }).click()
    await back('모서리').click()
    t(`${id} 둥근 쪽 기본값으로`, (await corners()) === '0000')
  }

  // 레이아웃이 놓은 것은 레이아웃이 정한 값으로 돌아간다
  await reset('')
  for (const layout of await page.evaluate(() => L.LAYOUTS.map(l => l.id))) {
    await page.evaluate(id => A.applyLayout(id), layout)
    const wrong = await page.evaluate(() => {
      const same = (a, b) => ['radius', 'dark', 'blur', 'sw', 'turn', 'opacity', 'px'].every(k => a[k] === b[k])
      return S.slide()
        .els.filter(e => !same(e, S.initial().els.get(e.id)))
        .map(e => e.slot)
    })
    t(`${layout}: 처음 모양이 기본값`, !wrong.length, wrong)
  }

  await page.evaluate(async () => {
    await A.applyLayout(L.LAYOUTS.find(l => l.items?.grid).id)
    const { id } = L.layoutList(S.slide())
    A.flag([id], { locked: false })
    S.select([id], true)
  })
  await wait(100)
  t('목록 간격도 되돌림', (await checkAll('목록')).includes('간격'))

  // 사진을 칸 가운데에 맞추기
  await reset('')
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 800 })
    canvas.getContext('2d').fillRect(0, 0, 800, 800)
    const image = C.image(200, 200, 400, 400, {
      id: 'p',
      src: canvas.toDataURL(),
      locked: true,
      zoom: 200,
      px: 30,
      py: 20
    })
    A.insert({ els: [image], groups: {}, unit: 'p' })
  })
  await wait(300)
  const photo = () => page.evaluate(() => S.slide().els.find(e => e.id === 'p'))
  /** 사진을 (dx, dy)만큼 끌고 놓기 직전의 안내선 수를 센다 */
  const pull = async (dx, dy, key) => {
    const [from, to] = [await at(400, 400), await at(400 + dx, 400 + dy)]
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    if (key) await page.keyboard.down(key)
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2)
    await page.mouse.move(to.x, to.y)
    await wait(50)
    const guides = await page.locator('.guide').count()
    await page.mouse.up()
    if (key) await page.keyboard.up(key)
    return guides
  }
  // 칸보다 400만큼 크므로 가로 80, 세로 120을 끌면 가운데가 된다
  t('가로 가운데 근처에서 안내선', (await pull(-77, 0)) === 1)
  t('가로 가운데에 붙음', (await photo()).px === 50 && (await photo()).py === 20, await photo())
  t('안내선은 놓으면 사라짐', (await page.locator('.guide').count()) === 0)
  await page.keyboard.press('Control+z')
  t('가로와 세로 모두 가운데', (await pull(-77, -123)) === 2 && (await photo()).py === 50)
  await page.keyboard.press('Control+z')
  t(
    'Ctrl을 누르면 붙지 않음',
    (await pull(-76, 0, 'Control')) === 0 && near((await photo()).px, 49, 0.5),
    await photo()
  )
  await page.keyboard.press('Control+z')
  t('가운데에서 멀면 붙지 않음', (await pull(-40, 0)) === 0 && near((await photo()).px, 40, 0.5))

  // 고르는 목록
  await reset("s.els.push(C.text('가나다', 200, 300, { id: 'a', fs: 60 }))")
  await page.evaluate(() => S.select(['a']))
  const weight = page.getByRole('combobox', { name: '굵기' })
  const options = page.getByRole('listbox')
  const fw = () => page.evaluate(() => S.slide().els[0].fw)
  await weight.click()
  t('지금 값에 표시', (await options.locator('[aria-selected=true]').textContent()) === '중간')
  const [field, menu] = [await weight.boundingBox(), await options.boundingBox()]
  t('목록은 칸 바로 아래', near(menu.y, field.y + field.height + 6) && near(menu.x, field.x), [field, menu])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  t('방향키와 Enter로 고르기', (await fw()) === 700 && !(await options.count()), await fw())
  t('목록의 방향키로 글자가 움직이지 않음', (await page.evaluate(() => S.slide().els[0].y)) === 300)
  await weight.click()
  await page.keyboard.press('Escape')
  t('Esc로 닫으면 그대로', (await fw()) === 700 && !(await options.count()))
  t('Esc는 목록만 닫음', await page.evaluate(() => S.get().sel.join() === 'a'))
  await page.setViewportSize({ width: 1500, height: 400 })
  await weight.click()
  const up = await options.boundingBox()
  t('아래가 좁아도 화면 안에 열림', up.y >= 0 && up.y + up.height <= 400, up)
}
