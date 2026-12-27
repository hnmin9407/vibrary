/** 모든 종류의 요소가 같은 규칙으로 선택, 이동, 크기 조절, 묶기, 되돌리기가 되는지 */
export const KINDS = {
  글자: `C.text('가나다 라마바', 300, 300, { id: 'a', fs: 60 })`,
  도형: `C.shape('rect', 300, 300, 240, 160, { id: 'a' })`,
  구분선: `C.line(300, 300, 300, 0, { id: 'a', sw: 2 })`,
  사진: `C.image(300, 300, 240, 160, { id: 'a' })`,
  로고: `C.image(300, 300, 240, 120, { id: 'a', logo: true, fit: 'contain' })`,
  아이콘: `C.icon('Heart', 300, 300, 120, { id: 'a' })`
}
export const elementSuite =
  name =>
  async ({ page, t, near, sel, el, box, js, wait, at, click, drag, none, reset }) => {
    const make = KINDS[name]
    const one = `s.els.push(${make})`
    await reset(one)
    const b0 = await box('a'),
      cx = b0.x + b0.w / 2,
      cy = b0.y + b0.h / 2
    // 1 선택
    await click(cx, cy)
    t('한 번 눌러 선택', (await sel()).join() === 'a')
    await none()
    await click(950, 950)
    t('빈 곳은 선택되지 않음', !(await sel()).length)
    if (name === '구분선') {
      await click(cx, cy + 7)
      t('조금 빗나가도 선택', (await sel()).join() === 'a')
    }
    if (name === '글자') {
      await click(b0.x + b0.w + 60, cy)
      t('글자 바깥 여백은 선택되지 않음', !(await sel()).length)
      t('테두리가 글자 크기', b0.w > 200 && b0.w < 420, b0)
    }
    // 2 글 수정
    await none()
    {
      const p = await at(cx, cy)
      await page.mouse.dblclick(p.x, p.y)
      await wait(50)
    }
    const ed = await page.evaluate(() => S.get().editing)
    t('두 번 누르기는 글자에서만 수정', name === '글자' ? ed === 'a' : ed === null, ed)
    if (name === '글자') {
      await page.keyboard.press('End')
      await page.keyboard.type(' 추가')
      await page.keyboard.press('Escape')
      t('고친 글이 반영됨', (await el('a')).html.endsWith(' 추가'), await el('a'))
      t('수정 뒤 선택 유지', (await sel()).join() === 'a')
      await page.keyboard.press('Control+z')
      t('글 수정 되돌리기 한 번', (await el('a')).html === '가나다 라마바')
      await page.keyboard.press('Control+z')
      t('더 되돌릴 것이 없음', (await el('a')).html === '가나다 라마바')
    }
    // 3 겹친 요소: 세 겹
    await reset(
      `s.els.push(C.shape('rect', 200, 200, 500, 400, { id: 'low' }), C.shape('ellipse', 250, 220, 400, 360, { id: 'mid' }), ${make})`
    )
    const order = []
    for (let i = 0; i < 4; i++) {
      await click(cx, cy)
      await wait(460)
      order.push((await sel()).join())
    }
    t('같은 자리를 다시 눌러 아래 요소', order.join() === 'a,mid,low,a', order)
    await page.evaluate(() => S.select(['low'], true))
    await drag(cx, cy, cx + 90, cy + 37, 'Control')
    t(
      '레이어에서 고른 아래 요소도 끌림',
      near((await el('low')).x, 290, 2) && near((await el('a')).x, name === '글자' ? 300 : b0.x),
      await el('low')
    )
    await page.keyboard.press('Control+z')
    await none()
    await page.evaluate(() => S.select(['low']))
    await drag(cx, cy, cx + 90, cy, 'Control')
    t('위에 보이는 요소를 끌면 그 요소가 움직임', near((await box('a')).x, b0.x + 90, 2) && (await el('low')).x === 200)
    await page.keyboard.press('Control+z')
    await page.evaluate(() => {
      const s = S.slide()
      S.commit({ ...s, els: s.els.map(e => (e.id === 'a' ? { ...e, locked: true } : e)) })
    })
    await none()
    await click(cx, cy)
    t('잠가도 고를 수 있음', (await sel()).join() === 'a')
    await page.evaluate(() => S.select(['a'], true))
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Delete')
    t('잠긴 것은 움직이거나 지워지지 않음', near((await box('a')).x, b0.x))
    // 4 여러 개
    await reset(
      `s.els.push(${make}, C.shape('rect', 700, 300, 120, 120, { id: 'b' }), C.shape('rect', 700, 700, 120, 120, { id: 'c' }))`
    )
    await drag(200, 200, 860, 480)
    t('끌어서 여러 개 선택', (await sel()).toSorted().join() === 'a,b', await sel())
    await click(760, 760, {})
    await none()
    await click(cx, cy)
    await page.keyboard.down('Shift')
    await click(760, 360)
    await page.keyboard.up('Shift')
    t('Shift로 추가', (await sel()).toSorted().join() === 'a,b', await sel())
    await drag(760, 360, 760, 480, 'Control')
    t('함께 옮기기', near((await box('a')).y, b0.y + 120, 2) && near((await el('b')).y, 420, 2), [
      await box('a'),
      await el('b')
    ])
    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+g')
    await none()
    await click(cx, cy)
    const g = await sel()
    t('묶으면 하나로 선택', g.length === 1 && g[0] !== 'a', g)
    await wait(420)
    await page.keyboard.press('ArrowDown')
    t('묶음을 옮기면 함께 움직임', near((await el('b')).y, 301) && near((await box('a')).y, b0.y + 1))
    await click(cx, cy + 1)
    await wait(460)
    t('묶음 안의 요소도 다시 눌러 선택', (await sel()).includes('a'), await sel())
    await page.evaluate(x => S.select([x]), g[0])
    await page.keyboard.press('Control+Shift+g')
    t('묶음 풀기', (await sel()).length === 2 && !(await el('a')).gid)
    // 5 옮기기와 크기
    await reset(`s.els.push(${make}, C.shape('rect', 700, 640, 120, 120, { id: 'b' }))`)
    {
      const p = await at(cx, cy),
        q = await at(763, cy + 150)
      await page.mouse.move(p.x, p.y)
      await page.mouse.down()
      await page.mouse.move(q.x, q.y, { steps: 6 })
      const gs = await page.evaluate(() => S.get().guides.length)
      t('안내선 표시', gs > 0)
      await page.mouse.up()
      const n = await box('a')
      t('가운데에 맞춰 붙음', near(n.x + n.w / 2, 760, 0.6), n)
    }
    await page.keyboard.press('Control+z')
    await none()
    await click(cx, cy)
    await page.keyboard.press('ArrowRight')
    t('방향키 1px', near((await box('a')).x, b0.x + 1, 0.1))
    await page.keyboard.press('Shift+ArrowDown')
    t('Shift+방향키 10px', near((await box('a')).y, b0.y + 10, 0.1))
    await drag(cx + 1, cy + 10, 3000, 3000)
    let n = await box('a')
    t('오른쪽 아래로 끌어도 슬라이드 안', n.x + n.w <= 1080.5 && n.y + n.h <= 1080.5 && n.w > 0, n)
    await drag(n.x + n.w / 2, n.y + n.h / 2 - (name === '구분선' ? 1 : 0), -3000, -3000)
    n = await box('a')
    t('왼쪽 위로 끌어도 슬라이드 안', n.x >= -0.5 && n.y >= -0.5, n)
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowLeft')
    t('방향키로도 밖으로 안 나감', (await box('a')).x >= -0.5)
    await reset(one)
    await click(cx, cy)
    {
      const h = await page.evaluate(() => {
        const q = document.querySelector('[data-handle=se],[data-end=end]').getBoundingClientRect()
        return { x: q.x + q.width / 2, y: q.y + q.height / 2 }
      })
      await page.mouse.move(h.x, h.y)
      await page.mouse.down()
      await page.mouse.move(h.x + 60, h.y + 60, { steps: 5 })
      await page.mouse.up()
      await wait(60)
      n = await box('a')
      t('손잡이로 크게', n.w > b0.w + 20 && near(n.x, b0.x, 1.5), [b0, n])
      if (['글자', '로고', '아이콘'].includes(name))
        t('비율 유지', near(n.w / n.h, b0.w / b0.h, (b0.w / b0.h) * 0.03), [b0, n])
      const h2 = await page.evaluate(() => {
        const q = document.querySelector('[data-handle=se],[data-end=end]').getBoundingClientRect()
        return { x: q.x + 5, y: q.y + 5 }
      })
      await page.mouse.move(h2.x, h2.y)
      await page.mouse.down()
      await page.mouse.move(1490, 990, { steps: 5 })
      await page.mouse.up()
      await wait(100)
      n = await box('a')
      t('크기를 키워도 슬라이드 안', n.x + n.w <= 1081 && n.y + n.h <= 1081, n)
    }
    // 7 되돌리기
    await reset(`s.els.push(${make}, C.shape('rect', 700, 640, 120, 120, { id: 'b' }))`)
    const states = [await js()],
      acts = [
        async () => {
          await click(cx, cy)
          await drag(cx, cy, cx + 60, cy + 80, 'Control')
        },
        () => page.keyboard.press('ArrowLeft'),
        () => page.keyboard.press('ArrowLeft'),
        () => page.keyboard.press('Control+d'),
        () => page.keyboard.press('Control+['),
        () => page.keyboard.press('Control+a').then(() => page.keyboard.press('Control+g')),
        () => page.keyboard.press('Delete')
      ]
    for (const f of acts) {
      await f()
      states.push(await js())
    }
    t(
      '동작마다 내용이 바뀜',
      states.every((x, i) => !i || x !== states[i - 1]),
      states.map((x, i) => i && x === states[i - 1])
    )
    let fine = true
    for (let i = states.length - 2; i >= 0; i--) {
      await page.keyboard.press('Control+z')
      if ((await js()) !== states[i]) {
        fine = false
        console.log('   되돌리기 어긋남', i)
      }
    }
    t('한 단계씩 정확히 되돌리기', fine)
    fine = true
    for (let i = 1; i < states.length; i++) {
      await page.keyboard.press('Control+Shift+z')
      if ((await js()) !== states[i]) fine = false
    }
    t('한 단계씩 정확히 다시 하기', fine)
  }
