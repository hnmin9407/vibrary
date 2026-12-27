/** 오버레이와 바탕 이미지 */
export default async ({ page, t, wait, near, at, button, paint: pick, choose: blend, reset, unfold, props }) => {
  const state = () => page.evaluate(() => S.slide())
  const backdrop = () =>
    page.evaluate(() => getComputedStyle(document.querySelector('[data-slide] .spread')).backgroundImage)

  // 사진 위로 번지는 바탕
  await reset('')
  await page.evaluate(() => A.applyLayout('cover-photo'))
  await wait(100)
  await pick('오버레이 색', '연한 메인색')
  const veil = () => page.evaluate(() => getComputedStyle(document.querySelector('[data-slide] .veil')).backgroundImage)
  t('사진 위로 덮임', /gradient/.test(await veil()))
  await button('사진 아래')
  t('사진 아래로', (await veil()) === 'none' && /gradient/.test(await backdrop()))
  await pick('오버레이 색', '메인색')
  t('색을 바꿔도 위아래는 그대로', (await veil()) === 'none')
  await button('사진 위')
  t('다시 사진 위로', /gradient/.test(await veil()))
  const reach = page.getByRole('slider', { name: '번짐' })
  await reach.fill('40')
  t(
    '번짐은 바탕과 사진에 함께',
    [await veil(), await backdrop()].every(css => css.includes('60%')),
    await veil()
  )
  await button('오버레이 기본값으로')
  t('오버레이 기본값으로', !(await state()).bgTo && !(await reach.count()))
  await page.evaluate(() => A.applyLayout('definition'))
  await wait(100)
  t('레이아웃이 깔아 둔 색은 사진 아래', (await state()).bgTo && (await veil()) === 'none')

  // 바탕 이미지
  await reset('')
  const choose = async (name, fill) => {
    const buffer = await page.evaluate(async color => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 60 })
      const context = canvas.getContext('2d')
      context.fillStyle = color
      context.fillRect(0, 0, 60, 60)
      return canvas.toDataURL().split(',')[1]
    }, fill)
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(name)])
    await chooser.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(buffer, 'base64') })
    await wait(400)
  }
  /** 화면에 실제로 보이는 슬라이드의 색. 자리를 주지 않으면 가운데 */
  const seen = async (...point) => {
    const { x, y } = await at(...(point.length ? point : [540, 540]))
    const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
    return page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const context = document.createElement('canvas').getContext('2d')
      context.drawImage(image, 0, 0)
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }, shot.toString('base64'))
  }
  const looks = async (...rgb) => (await seen()).every((v, i) => near(v, rgb[i], 4))
  await page.evaluate(() => S.commit({ ...S.slide(), bg: '#ff8000', bgTo: undefined }))
  await choose('바탕 이미지 넣기', '#808080')
  t('바탕 이미지 넣기', await looks(128, 128, 128), await seen())
  const effects = page.getByRole('button', { name: '이미지 효과', exact: true })
  t('맞춤과 효과는 처음에 접혀 있음', (await props.locator('.sub > [aria-expanded=false]').count()) === 2)
  await effects.click()
  t('필요한 것만 펼침', (await props.locator('.sub > [aria-expanded=false]').count()) === 1)
  await unfold(props)
  const option = value => page.locator(`.options:not(.leaving) [role=option][data-value="${value}"]`)
  const js = () => page.evaluate(() => JSON.stringify(S.get().doc))
  const plain = await js()
  await page.getByRole('combobox', { name: '혼합' }).click()
  await option('multiply').hover()
  t('목록에 올리면 바로 섞여 보임', await looks(128, 64, 0), await seen())
  await option('screen').hover()
  t('옮기면 따라 바뀜', await looks(255, 192, 128), await seen())
  t(
    '원래 값의 표시는 그대로',
    (await page.locator('.options:not(.leaving) [role=option][aria-selected=true]').textContent()) === '표준'
  )
  t('미리 보는 것은 저장하지 않음', await page.evaluate(() => S.snapshot().slides[0].bgPhoto.blend === 'normal'))
  const field = await page.getByRole('combobox', { name: '혼합' }).boundingBox()
  await page.mouse.move(field.x + 20, field.y + 10)
  t('벗어나면 원래대로', (await js()) === plain && (await looks(128, 128, 128)), await seen())
  await page.keyboard.press('ArrowDown')
  t('방향키로도 미리 보임', await looks(128, 64, 0), await seen())
  await page.keyboard.press('Escape')
  t('닫으면 원래대로', (await js()) === plain)
  await blend('혼합', 'multiply')
  await page.keyboard.press('Control+z')
  t('고른 것만 되돌리기 한 단계', (await js()) === plain)
  await blend('혼합', 'multiply')
  t('바탕색과 곱하기로 섞임', await looks(128, 64, 0), await seen())
  await blend('혼합', 'normal')
  await page.getByRole('slider', { name: '투명도' }).fill('50')
  t('바탕 이미지 투명도', await looks(192, 128, 64), await seen())
  await page.getByRole('slider', { name: '흐리게' }).fill('20')
  t('흐리게 해도 가장자리까지 채움', await looks(192, 128, 64), await seen())
  await page.evaluate(() => A.updateBackdrop({ opacity: 100 }, 'one'))
  const side = name =>
    page.locator('.props').getByRole('group', { name: '스며들기' }).getByRole('button', { name, exact: true }).click()
  const POINTS = { 왼쪽: [4, 540], 오른쪽: [1076, 540], 위: [540, 4], 아래: [540, 1076] }
  const [ground, solid] = [
    [255, 128, 0],
    [128, 128, 128]
  ]
  for (const [name, [x, y]] of Object.entries(POINTS)) {
    await side(name)
    const [edge, across] = [await seen(x, y), await seen(1080 - x, 1080 - y)]
    const like = (got, want) => got.every((v, i) => near(v, want[i], 6))
    t(`${name}으로 갈수록 바탕색으로 스며듦`, like(edge, ground) && like(across, solid), [edge, across])
  }
  await side('없음')
  t('스며들기를 없앰', (await looks(...solid)) && (await page.evaluate(() => !S.slide().bgPhoto.fade)))
  await page.evaluate(() => A.updateBackdrop({ opacity: 50 }, 'one'))
  // 크기와 위치: 네 귀퉁이의 색이 다른 사진
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 100 })
    const c = canvas.getContext('2d')
    for (const [i, color] of ['#ff0000', '#00ff00', '#0000ff', '#ffff00'].entries()) {
      c.fillStyle = color
      c.fillRect((i % 2) * 100, i < 2 ? 0 : 50, 100, 50)
    }
    S.commit({ ...S.slide(), bgPhoto: C.backdropPhoto(canvas.toDataURL()) })
  })
  const move = (name, value) => page.locator('.props').getByRole('slider', { name }).fill(value)
  const colorAt = async (x, y) => (await seen(x, y)).map(v => (v > 128 ? 1 : 0)).join('')
  t('처음에는 가운데', (await colorAt(400, 300)) === '100' && (await colorAt(700, 300)) === '010')
  const idle = name => props.getByRole('slider', { name }).isDisabled()
  await page.waitForFunction(() => document.querySelector('.props .idle:disabled'))
  t('여유가 없는 방향은 쓸 수 없음', !(await idle('가로 위치')) && (await idle('세로 위치')))
  await move('가로 위치', '100')
  t('오른쪽 끝으로', (await colorAt(400, 300)) === '010', await colorAt(400, 300))
  await move('가로 위치', '50')
  await move('사진 크기', '200')
  t('키우면 다시 쓸 수 있음', !(await idle('세로 위치')))
  await move('세로 위치', '0')
  t('키우고 위로', (await colorAt(400, 900)) === '100', await colorAt(400, 900))
  await move('사진 크기', '50')
  t('줄이면 바탕색이 드러남', near((await seen(540, 1000))[1], 128, 6), await seen(540, 1000))
  t('줄이면 잘린 부분까지 보임', (await colorAt(60, 100)) === '100', await seen(60, 100))
  await button('바탕 기본값으로')
  t(
    '크기와 위치도 기본값으로',
    await page.evaluate(() => [S.slide().bgPhoto].every(p => p.zoom === 100 && p.px === 50 && p.py === 50))
  )
  await page.evaluate(() => S.commit({ ...S.slide(), bg: '#ff8000', bgPhoto: { ...S.slide().bgPhoto, opacity: 50 } }))
  await page.getByRole('slider', { name: '흐리게' }).fill('20')
  await choose('사진 바꾸기', '#000000')
  const { opacity, blur } = await page.evaluate(() => S.slide().bgPhoto)
  t('바꿔도 효과는 그대로', opacity === 50 && blur === 20 && (await looks(128, 64, 0)), await seen())
  await page.evaluate(() => A.updateBackdrop({ opacity: 100 }, 'one'))
  await page.evaluate(() => S.commit({ ...S.slide(), bgTo: '#ffffff', bgReach: 100 }))
  t('오버레이는 바탕 이미지 위로', await looks(128, 128, 128), await seen())
  await page.evaluate(() => A.applyLayout('causes'))
  t('레이아웃을 바꿔도 바탕 이미지 유지', await page.evaluate(() => !!S.slide().bgPhoto))
  await button('바탕 이미지 지우기')
  t('바탕 이미지 지우기', await page.evaluate(() => !S.slide().bgPhoto))
  await page.keyboard.press('Control+z')
  t('지운 바탕 이미지 되돌리기', await page.evaluate(() => !!S.slide().bgPhoto))
}
