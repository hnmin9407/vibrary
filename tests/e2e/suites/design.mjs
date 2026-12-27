/** 레이아웃, 글꼴, 색, 비율을 실제로 눌러 바꿔 본다 */
export default async ({ page, t, wait, near, button, paint: pick, choose: select, reset, dbl, drag, left }) => {
  const state = () => page.evaluate(() => ({ ...S.slide(), theme: S.get().doc.theme, h: S.get().doc.h }))
  const slot = name => page.evaluate(n => S.slide().els.find(e => L.slotKey(S.slide(), e) === n), name)
  const choose = async name => {
    await page.evaluate(() => S.select([]))
    await button('레이아웃 바꾸기')
    await button(name)
    await button('닫기')
    await wait(200)
  }
  const type = async (name, text) => {
    const { x, y, w, align } = await slot(name)
    await dbl(x + (align === 'center' ? w / 2 : 20), y + 20)
    await page.keyboard.press('Control+a')
    await page.keyboard.type(text)
    await page.keyboard.press('Escape')
    await wait(120)
  }

  await reset('')
  await page.evaluate(() => openStarter())

  // 글을 고치면 자리가 다시 맞는다
  await choose('왼쪽 표시가 있는 가로 카드')
  await wait(400)
  const before = await slot('0:item.card')
  await type('title', '첫 줄이 길어서 두 줄이 되고 세 줄까지 이어지는 제목을 써 본다면 이렇게 됩니다 정말로요')
  const after = await slot('0:item.card')
  t('제목이 길어지면 카드가 내려감', after.y > before.y + 20 && after.h < before.h, [before.y, after.y])
  await page.keyboard.press('Control+z')
  t('글과 자리를 한 번에 되돌림', (await slot('0:item.card')).y === before.y)

  await type('0:item.title', '첫 카드')
  await page.evaluate(() => S.select([]))
  await button('레이아웃 바꾸기')
  t(
    '레이아웃 이름이 겹치지 않음',
    await page.evaluate(() => new Set(L.LAYOUTS.map(l => l.name)).size === L.LAYOUTS.length)
  )
  const glyphs = await page.evaluate(() => ({
    layouts: L.LAYOUTS.length,
    drawn: [...document.querySelectorAll('.editor .left .glyph')].filter(svg => {
      const boxes = [...svg.querySelectorAll('path')].map(p => p.getBBox()).filter(b => b.width > 0)
      return boxes.length > 0 && boxes.every(b => b.x >= 0 && b.y >= 0 && b.x + b.width <= 36 && b.y + b.height <= 36)
    }).length
  }))
  t('레이아웃마다 기호가 있고 칸을 벗어나지 않음', glyphs.drawn === glyphs.layouts, glyphs)
  {
    const shown = page.locator('.layout-preview')
    const doc = () => page.evaluate(() => JSON.stringify(S.get().doc))
    const saved = await doc()
    const tile = page.getByRole('button', { name: '위아래로 나눈 가로 카드', exact: true })
    await tile.hover()
    t('레이아웃에 올리면 지금 글이 들어간 모습이 보임', (await shown.textContent()).includes('첫 카드'))
    await wait(350)
    const { x, y, width, height } = await shown.boundingBox()
    const { width: right, height: bottom } = page.viewportSize()
    t('미리 보기가 화면 안에 있음', x >= 0 && y >= 0 && x + width <= right && y + height <= bottom)
    t('올려 보기만 하면 슬라이드가 그대로', (await doc()) === saved)
    await shown.evaluate(box => (window.box = box))
    await page.getByRole('button', { name: '둥근 가로 카드', exact: true }).hover()
    await wait(350)
    t(
      '옆 레이아웃으로 옮기면 같은 창이 이어짐',
      await shown.evaluate(box => box === window.box && box.dataset.on === 'true')
    )
    await page.mouse.move(700, 20)
    await wait(450)
    t('벗어나면 미리 보기가 사라짐', (await shown.count()) === 0)
  }
  await button('닫기')
  await choose('위아래로 나눈 가로 카드')
  t('레이아웃을 바꿔도 카드 글이 이어짐', (await slot('0:item.title')).html === '첫 카드')

  // 직접 고친 것은 다시 배치해도 남는다
  await page.evaluate(() => {
    const title = S.slide().els.find(e => e.slot === 'title')
    A.update([title], { color: '#d64545' })
    A.insert({ els: [C.shape('ellipse', 700, 60, 90, 90, { id: 'mine' })], groups: {}, unit: 'mine' })
    S.select([])
  })
  const placed = await slot('title')
  await button('공통')
  await select('제목 글꼴', 'Noto Serif KR', left)
  await page.waitForFunction(() => S.get().doc.theme.titleFont === 'Noto Serif KR')
  const serif = await state()
  t('글꼴을 바꿔도 직접 바꾼 색 유지', (await slot('title')).color === '#d64545')
  t(
    '직접 넣은 요소 유지',
    serif.els.some(e => e.id === 'mine' && e.x === 700)
  )
  await page.keyboard.press('Control+z')
  t('글꼴 되돌리기', (await state()).theme.titleFont === null && (await slot('title')).y === placed.y)

  // 바탕
  t(
    '흰색과 구분되는 바탕',
    await page.evaluate(() => {
      const env = S.envOf(S.get().doc)
      return L.LAYOUTS.every(l => L.layoutSlide(L.defaultRef(l.id), {}, env).bg !== 'var(--c-white)')
    })
  )
  await pick('오버레이 색', '연한 메인색', left)
  const backdrop = () =>
    page.evaluate(() => getComputedStyle(document.querySelector('[data-slide] .spread')).backgroundImage)
  t('번지는 바탕', (await state()).bgTo === 'var(--c-tint)' && /gradient/.test(await backdrop()))
  await pick('오버레이 색', '없음', left)
  t('한 가지 바탕색으로', (await backdrop()) === 'none')

  // 색
  const paint = () =>
    page.evaluate(() => getComputedStyle(document.querySelector('[data-slide]')).getPropertyValue('--c-main'))
  await pick('메인색', '#6B7F3A', left)
  t('메인색 바꾸기', (await paint()) === '#6b7f3a')
  await page.evaluate(() => A.setTheme({ main: '#f6e27a' }))
  const [plain, readable] = await page.evaluate(() => {
    const css = getComputedStyle(document.querySelector('[data-slide]'))
    return ['--c-main', '--c-mainText'].map(name => css.getPropertyValue(name))
  })
  t('연한 메인색이면 글자색 보정', plain === '#f6e27a' && readable && readable !== plain, [plain, readable])
  await button('색 기본값으로', left)
  t('메인색 기본값으로', (await paint()) === '#2b6496')

  // 비율
  const [y0, h0] = await page.evaluate(() => [S.slide().els.find(e => e.id === 'mine').y, S.get().doc.h])
  await button('4:5')
  await page.waitForFunction(() => S.get().doc.h === 1350)
  const tall = await state()
  const cards = tall.els.filter(e => e.role === 'bg')
  t('4:5 비율로 다시 배치', near(Math.max(...cards.map(e => e.y + e.h)), 1350 - 60, 2), cards.at(-1))
  t('직접 넣은 요소도 비율에 맞게 옮김', near(tall.els.find(e => e.id === 'mine').y, ((y0 + 45) * 1350) / h0 - 45))
  await button('1:1')
  await page.waitForFunction(() => S.get().doc.h === 1080)

  // 목록
  await page.evaluate(() => S.select([L.layoutList(S.slide()).id], true))
  t('잠긴 목록은 한 줄 개수를 못 바꿈', !(await page.getByRole('group', { name: '한 줄에' }).count()))
  await page.getByRole('switch', { name: '잠금' }).click()
  const items = () => page.evaluate(() => L.layoutList(S.slide()).list.items)
  const count = (await items()).length
  await page.evaluate(() => S.select([L.layoutList(S.slide()).list.items[0]], true))
  await button('항목 순서 뒤로')
  t('카드 순서 바꾸기', (await slot('1:item.title')).html === '첫 카드')
  await page.evaluate(() => S.select([L.layoutList(S.slide()).list.items[0]], true))
  await button('항목 지우기')
  t('카드 지우기', (await items()).length === count - 1)
  await page.evaluate(() => S.select([L.layoutList(S.slide()).list.items[0]], true))
  await page.keyboard.press('Control+d')
  t('카드 복제', (await slot(`${count - 1}:item.title`))?.html === '첫 카드', await items())
  await page.evaluate(() => S.select([]))
  await wait(50)

  // 처음 모양으로, 지운 글 다시 넣기
  await page.evaluate(() => {
    S.select([S.slide().els.find(e => e.slot === 'title').id])
    A.flag(S.get().sel, { locked: false })
    A.remove()
    S.select([])
  })
  await page.getByRole('switch', { name: '제목', exact: true }).click()
  await page.waitForFunction(() => S.slide().els.some(e => e.slot === 'title'))
  t('지운 제목 다시 넣기', (await slot('title')).html === '제목을 입력해 주세요')
  const home = await slot('0:item.title')
  await page.evaluate(id => {
    S.select([id])
    A.nudge(40, 0, false)
    S.select([])
  }, home.id)
  await button('레이아웃 기본값으로')
  await wait(150)
  t('레이아웃 기본값으로', (await slot('0:item.title')).x === home.x)

  // O·X 표시
  await choose('왼쪽 표시가 있는 가로 카드')
  await page.evaluate(() => S.select([S.slide().els.find(e => e.slot === 'item.mark').id]))
  await button('X')
  t('O를 X로', (await slot('0:item.mark')).icon === 'X' && (await slot('0:item.mark')).color === 'var(--c-sub)')
  await page.evaluate(() => S.select([]))

  // 둘러 놓은 항목
  await choose('원으로 도는 순환')
  const ring = () =>
    page.evaluate(() => {
      const { items } = L.layoutList(S.slide()).list
      const at = items.map(id => S.slide().groups[id].cell)
      const middle = key => at.reduce((sum, c) => sum + c[key], 0) / at.length
      const [cx, cy] = [middle('x'), middle('y')]
      const far = at.map(c => Math.hypot(c.x - cx, c.y - cy))
      return { count: items.length, spread: Math.max(...far) - Math.min(...far) }
    })
  const round = await ring()
  await page.evaluate(() => {
    const { id, list } = L.layoutList(S.slide())
    A.flag([id], { locked: false })
    S.select([list.items[1]], true)
  })
  await button('항목 지우기')
  const fewer = await ring()
  t('항목을 지워도 원형으로 고르게', fewer.count === round.count - 1 && fewer.spread < 2, [round, fewer])
  await page.keyboard.press('Control+z')
  await page.evaluate(() => S.select([]))
  await wait(50)

  // 찾아 바꾸기
  await button('바꾸기')
  await page.getByLabel('찾을 말').fill('첫 카드')
  await page.getByLabel('바꿀 말').fill('새 이름')
  await page.getByRole('button', { name: /모두 바꾸기/ }).click()
  t('찾아 바꾸기', (await page.evaluate(() => JSON.stringify(S.get().doc))).includes('새 이름'))
  t('남은 것 없음', !(await page.evaluate(() => JSON.stringify(S.get().doc))).includes('첫 카드'))

  // 공통 로고
  const pixel = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 800 })
    canvas.getContext('2d').fillRect(0, 0, 400, 800)
    return canvas.toDataURL()
  })
  await page.evaluate(src => A.setTheme({ logo: { src, w: 200, h: 40 } }), pixel)
  t(
    '모든 슬라이드에 로고',
    await page.evaluate(() => S.get().doc.slides.every(s => s.els.filter(e => e.slot === 'logo').length === 1))
  )
  const crowded = await page.evaluate(() =>
    L.LAYOUTS.flatMap(({ id, group }) => {
      const { els } = A.newSlide(id)
      const logo = els.find(e => e.slot === 'logo')
      // 세로 사진 위에 로고를 얹는 레이아웃
      const onPhoto = id === 'signs'
      const up = ['표지'].includes(group) || ['message', 'end-summary'].includes(id)
      const over = els.filter(e => {
        const { x, y, w, h } = { ...e, h: e.type === 'text' ? e.fs : e.h }
        const apart = x >= logo.x + logo.w || x + w <= logo.x || y >= logo.y + logo.h || y + h <= logo.y
        return (
          e !== logo &&
          !(e.hug && e.x < logo.x) &&
          !apart &&
          !(up && (e.type === 'image' || e.h > 500)) &&
          !(onPhoto && e.type === 'image')
        )
      })
      const side = Math.min(logo.x, 1080 - logo.x - logo.w)
      const centered = Math.abs(logo.x + logo.w / 2 - 540) < 1
      const low = logo.y > 900 && (onPhoto ? 1080 - logo.x - logo.w === 64 : centered)
      const placed = up ? side === 64 && logo.y < 120 : low
      return [...over.map(e => `${id} ${e.slot}`), ...(placed ? [] : [`${id} ${logo.x} ${logo.y}`])]
    })
  )
  t('로고는 표지와 마무리만 위에, 나머지는 아래 가운데에 놓이고 다른 것과 겹치지 않음', !crowded.length, crowded)
  await page.evaluate(() => A.setTheme({ logo: null }))

  // 메인색으로 칠한 면의 글자
  const onMain = main =>
    page.evaluate(async main => {
      await A.setTheme({ main })
      await new Promise(requestAnimationFrame)
      return getComputedStyle(document.querySelector('[data-slide]')).getPropertyValue('--c-onMain')
    }, main)
  const { main } = await page.evaluate(() => S.get().doc.theme)
  for (const tone of ['#2b6496', '#329898', '#4a9fd8', '#f08030'])
    t(`${tone} 위에는 흰 글자`, (await onMain(tone)) === '#ffffff')
  for (const tone of ['#f2c14e', '#a9c0e0']) t(`${tone} 위에는 검은 글자`, (await onMain(tone)) === '#121416')
  await page.evaluate(main => A.setTheme({ main }), main)
  t('로고 삭제', await page.evaluate(() => S.get().doc.slides.every(s => !s.els.some(e => e.slot === 'logo'))))

  // 사진의 보이는 부분
  await reset('')
  await page.evaluate(src => {
    A.insert({ els: [C.image(200, 200, 400, 400, { id: 'p', src })], groups: {}, unit: 'p' })
    S.select([])
  }, pixel)
  await wait(450)
  await dbl(400, 400)
  await drag(400, 400, 400, 500)
  const photo = await page.evaluate(() => S.slide().els.find(e => e.id === 'p'))
  t('두 번 눌러 사진 안쪽을 끌기', near(photo.py, 25, 2) && photo.y === 200, [photo.py, photo.y])
  await page.keyboard.press('Escape')
  t('Esc로 마치기', await page.evaluate(() => S.get().framing === null && S.get().sel.join() === 'p'))
}
