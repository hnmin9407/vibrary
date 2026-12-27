/** 잠금: 배치만 고정하고 글, 사진, 꾸밈은 바꿀 수 있다 */
export default async ({ page, t, wait, at, reset, drag, dbl, click, sel, none, ready, unfold }) => {
  const find = slot => page.evaluate(n => S.slide().els.find(e => e.slot === n), slot)
  const place = ({ x, y, w, h }) => [x, y, w, h].join()
  const middle = e => [e.x + 150, e.y + 30]

  await reset('')
  await page.evaluate(() => A.applyLayout('cover-photo'))
  await wait(200)
  t('레이아웃이 놓은 요소는 모두 잠김', await page.evaluate(() => S.slide().els.every(e => e.locked)))

  const title = await find('title')
  await click(...middle(title))
  t('잠겨 있어도 고를 수 있음', (await sel()).join() === title.id)
  t('잠겨 있으면 크기 손잡이 없음', (await page.locator('.hd').count()) === 0)
  await none()
  await drag(...middle(title), title.x + 400, title.y + 200)
  t('잠긴 것을 끌면 그대로', place(await find('title')) === place(title))
  t('잠긴 것을 끌면 알림', (await page.locator('.toast').textContent()) === '잠긴 요소')
  await page.keyboard.press('Delete')
  t('잠긴 것은 지워지지 않음', !!(await find('title')))

  await none()
  await dbl(...middle(title))
  await page.keyboard.press('Control+a')
  await page.keyboard.type('새 제목')
  await page.keyboard.press('Escape')
  await wait(100)
  t('잠긴 채로 글 수정', (await find('title')).html === '새 제목' && (await find('title')).locked)

  await none()
  const photo = await find('photo')
  await page.evaluate(async ({ x, y, w, h }) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 40 })
    canvas.getContext('2d').fillRect(0, 0, 40, 40)
    const blob = await new Promise(resolve => canvas.toBlob(resolve))
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File([blob], 'a.png', { type: 'image/png' }))
    const r = document.querySelector('.page').getBoundingClientRect()
    const k = r.width / S.get().doc.w
    const at = { clientX: r.left + (x + w / 2) * k, clientY: r.top + (y + h / 2) * k }
    document.querySelector('.stage').dispatchEvent(new DragEvent('drop', { ...at, dataTransfer, bubbles: true }))
  }, photo)
  await wait(400)
  const filled = await find('photo')
  t('잠긴 사진 칸에 사진 넣기', !!filled.src && place(filled) === place(photo) && filled.locked)

  // 칸은 그대로 두고 안의 사진만 맞춘다
  const center = [photo.x + photo.w / 2, photo.y + photo.h / 2]
  await none()
  await drag(...center, center[0], center[1] + 100)
  const moved = await find('photo')
  const long = photo.w
  const shift = (now, before, length) => ((photo.h - length) * (now.py - before.py)) / 100
  t('잠긴 사진을 끌면 사진만 따라 움직임', Math.abs(shift(moved, filled, long) - 100) < 3, [filled.py, moved.py])
  t('사진을 끌어도 칸은 그대로', place(moved) === place(photo))

  await unfold()
  await page.getByRole('slider', { name: '사진 크기' }).fill('200')
  await wait(50)
  const image = () =>
    page.evaluate(id => document.querySelector(`[data-el="${id}"] img`).getBoundingClientRect().width, photo.id)
  const box = await page.evaluate(w => (document.querySelector('.page').clientWidth / S.get().doc.w) * w, photo.w)
  t('칸 안의 사진 크기', (await find('photo')).zoom === 200 && Math.abs((await image()) - box * 2) < 2)
  t('사진 크기를 바꿔도 칸은 그대로', place(await find('photo')) === place(photo))
  await none()
  await drag(...center, center[0] + 80, center[1])
  const wide = await find('photo')
  t('키운 사진은 옆으로도 움직임', Math.abs(((photo.w - long * 2) * (wide.px - 50)) / 100 - 80) < 3, wide.px)

  // 끄는 중에 휠을 굴리면 칸 안의 사진 크기가 바뀐다
  const zoom = async () => (await find('photo')).zoom ?? 100
  const wheel = async y => {
    await page.mouse.wheel(0, y)
    await wait(80)
  }
  const spot = await at(...center)
  const held = await find('photo')
  await page.mouse.move(spot.x, spot.y)
  await wheel(-100)
  t('누르지 않고 휠을 굴리면 그대로', (await zoom()) === 200, await zoom())
  await none()
  await page.mouse.move(spot.x, spot.y)
  await page.mouse.down()
  await wheel(-100)
  t('누른 채 휠을 굴리면 10% 커짐', (await zoom()) === 210, await zoom())
  t('휠을 굴린 사진이 골라짐', (await sel()).join() === photo.id)
  await page.mouse.move(spot.x + 40, spot.y, { steps: 4 })
  const pulled = await find('photo')
  await wheel(-100)
  const grown = await find('photo')
  t('끄는 중에 휠을 굴려도 커짐', pulled.px !== held.px && grown.zoom === 220, [pulled.zoom, grown.zoom])
  t('크기를 바꿔도 끌던 자리 그대로', Math.abs(grown.px - pulled.px) < 0.01, [pulled.px, grown.px])
  await page.mouse.move(spot.x + 80, spot.y, { steps: 4 })
  const further = await find('photo')
  t('크기를 바꾼 뒤 이어서 끌림', further.px !== grown.px && further.zoom === 220, further.px)
  await page.mouse.up()
  t('손을 떼면 그대로 남음', (await zoom()) === 220 && place(await find('photo')) === place(photo))
  await page.keyboard.press('Control+z')
  const undone = await find('photo')
  t('끌기와 휠은 한 번에 되돌림', undone.zoom === held.zoom && undone.px === held.px, [undone.zoom, undone.px])

  await page.getByRole('slider', { name: '사진 크기' }).fill('99')
  await page.mouse.move(spot.x, spot.y)
  await page.mouse.down()
  for (let i = 0; i < 5; i++) await wheel(-10)
  t('어중간한 크기는 10% 단위로 맞춰짐', (await zoom()) === 100, await zoom())
  await wheel(100)
  t('휠을 내리면 10% 작아짐', (await zoom()) === 90, await zoom())
  for (let i = 0; i < 10; i++) await wheel(100)
  t('가장 작은 크기에서 멈춤', (await zoom()) === 10, await zoom())
  await page.keyboard.press('Escape')
  await page.mouse.up()
  t('끄는 중에 Esc를 누르면 취소', (await zoom()) === 99, await zoom())
  await page.keyboard.press('Control+z')

  await page.evaluate(() => A.applyLayout('cover-news'))
  t('레이아웃을 바꿔도 사진 크기 유지', (await find('photo')).zoom === 200)
  await page.keyboard.press('Control+z')

  await page.evaluate(id => S.select([id], true), title.id)
  const lock = page.locator('.props').getByRole('switch', { name: '잠금' })
  await lock.click()
  t('잠금을 풀면 위치와 크기가 나옴', await page.getByLabel('X', { exact: true }).isVisible())
  await lock.click()
  t('같은 자리에서 다시 잠금', (await find('title')).locked && !(await page.getByLabel('X', { exact: true }).count()))
  await lock.click()
  const free = await find('title')
  t('고른 것만 잠금이 풀림', !free.locked && (await find('photo')).locked)
  await none()
  await drag(...middle(free), free.x + 190, free.y + 90)
  t('잠금을 풀면 옮겨짐', place(await find('title')) !== place(free))

  // 묶음 안에 잠긴 것이 남아 있으면 묶음째 옮기지 않는다
  await page.evaluate(() => A.applyLayout('causes'))
  await page.evaluate(() => {
    const list = L.layoutList(S.slide()).id
    A.flag([S.slide().els.find(e => e.slot === 'item.title').id], { locked: false })
    S.select([list], true)
  })
  const before = await page.evaluate(() =>
    S.slide()
      .els.map(e => e.x)
      .join()
  )
  await page.keyboard.press('ArrowRight')
  t(
    '일부만 풀린 묶음은 그대로',
    (await page.evaluate(() =>
      S.slide()
        .els.map(e => e.x)
        .join()
    )) === before
  )

  // 사진 위에 로고가 놓여 있거나 잠금을 풀었어도 누른 채 휠을 굴리면 사진 크기가 바뀐다
  await page.evaluate(async src => {
    await A.setTheme({ logo: { src, w: 400, h: 60 }, logoStyle: { place: 'topRight' } })
    await A.applyLayout('device')
    S.commit({ ...S.slide(), els: S.slide().els.map(e => (e.slot === 'photo' ? { ...e, src, zoom: undefined } : e)) })
    S.select([])
  }, filled.src)
  const wheelOn = async slot => {
    const el = await find(slot)
    const spot = await at(el.x + el.w / 2, el.y + el.h / 2)
    await page.mouse.move(spot.x, spot.y)
    await page.mouse.down()
    await wheel(100)
    await page.mouse.up()
    return zoom()
  }
  const under = await find('photo')
  t('로고 위에서 눌러도 뒤의 사진 크기가 바뀜', (await wheelOn('logo')) === 90, await zoom())
  await page.evaluate(id => A.flag([id], { locked: false }), under.id)
  await none()
  t('잠금을 푼 사진도 크기가 바뀜', (await wheelOn('photo')) === 80, await zoom())
  t('사진 크기를 바꿔도 칸은 그대로 있음', place(await find('photo')) === place(under))
  await page.keyboard.press('Control+z')
  await page.evaluate(() => A.setTheme({ logo: null }))
  await page.evaluate(() => A.applyLayout('causes'))
  await page.evaluate(() => A.flag([S.slide().els.find(e => e.slot === 'item.title').id], { locked: false }))

  await wait(900)
  await page.reload()
  await ready()
  t('새로 고쳐도 잠금과 풀림이 유지됨', !(await find('item.title')).locked && (await find('title')).locked)
}
