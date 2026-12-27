/** 카테고리를 여닫고 탭을 고를 때의 움직임, 화면 안에 열리는 목록 */
export default async ({ page, t, reset, tab, button, wait }) => {
  await reset("s.els.push(C.text('가나다', 200, 300, { id: 'a' }))")
  await button('공통')
  await wait(400)
  /** act를 한 뒤 화면이 그려질 때마다 잰 값 */
  const track = async (measure, act) => {
    await page.evaluate(code => {
      const measure = new Function(`return ${code}`)
      const seen = (window.seen = [])
      const end = performance.now() + 700
      const look = () => {
        seen.push(measure())
        if (performance.now() < end) requestAnimationFrame(look)
      }
      look()
    }, measure)
    await act()
    await wait(800)
    return page.evaluate(() => window.seen)
  }
  /** 처음과 끝 사이의 값을 거쳐 갔는지 */
  const glides = all => {
    const [from, to] = [all[0], all.at(-1)]
    return from !== to && all.some(v => v > Math.min(from, to) + 1 && v < Math.max(from, to) - 1)
  }

  const thumb = `new DOMMatrix(getComputedStyle(document.querySelector('[aria-label="비율"]'), '::before').transform).e`
  const moved = await track(thumb, () => tab('비율', '4:5'))
  t('탭의 고른 칸이 미끄러져 감', glides(moved), moved)

  const fold = "document.querySelector('.editor .left .fold').getBoundingClientRect().height"
  const head = page.locator('.editor .left .sec h3 [aria-expanded]').first()
  const closing = await track(fold, () => head.click())
  t('카테고리가 부드럽게 접힘', glides(closing) && closing.at(-1) === 0, closing)
  t(
    '접으면 안의 칸을 쓸 수 없음',
    await page
      .locator('.editor .left .fold')
      .first()
      .evaluate(e => e.inert)
  )
  const opening = await track(fold, () => head.click())
  t('부드럽게 펼쳐짐', glides(opening) && opening.at(-1) === closing[0], opening)

  // 제목 옆 단추로 한꺼번에
  for (const panel of ['.editor .left', '.props']) {
    const other = panel === '.props' ? '.editor .left' : '.props'
    const press = name => page.locator(`${panel} .head`).getByRole('button', { name, exact: true }).click()
    const count = (where, open) => page.locator(`${where} .sec h3 [aria-expanded=${open}]`).count()
    const all = await count(panel, true)
    await press('모두 접기')
    t(`${panel}: 모두 접힘`, all > 3 && (await count(panel, false)) === all)
    t(`${panel}: 다른 패널은 그대로`, !(await count(other, false)))
    await page.locator(`${panel} .sec h3 [aria-expanded]`).first().click()
    await press('모두 접기')
    await press('모두 펼치기')
    t(`${panel}: 모두 펼쳐짐`, (await count(panel, true)) === all)
  }
  await wait(400)

  // 스크롤 막대는 마우스를 올린 곳에만
  const bar = selector =>
    page.evaluate(
      s => getComputedStyle(document.querySelector(s), '::-webkit-scrollbar-thumb').backgroundColor,
      selector
    )
  const HIDDEN = 'rgba(0, 0, 0, 0)'
  const away = () => page.mouse.move(700, 20)
  await away()
  await wait(400)
  t(
    '평소에는 스크롤 막대가 보이지 않음',
    (await bar('.editor .left .scroll')) === HIDDEN,
    await bar('.editor .left .scroll')
  )
  await page.locator('.editor .left .scroll').hover()
  await wait(400)
  t('패널에 마우스를 올리면 나타남', (await bar('.editor .left .scroll')) !== HIDDEN)
  t('다른 패널에는 나타나지 않음', (await bar('.props .scroll')) === HIDDEN)
  await away()
  await wait(400)
  t('벗어나면 사라짐', (await bar('.editor .left .scroll')) === HIDDEN)

  // 접히는 동안 가리던 것은 풀려서 목록이 잘리지 않는다
  await page.evaluate(() => S.select(['a']))
  for (const label of ['글꼴', '굵기', '크기 고르기', '글자 간격 고르기']) {
    const open = page.locator(`.props [aria-label="${label}"][aria-haspopup=listbox]`)
    await open.click()
    const list = await page.getByRole('listbox').boundingBox()
    const size = page.viewportSize()
    t(`${label}: 목록이 화면 안에 있음`, list.x >= 0 && list.x + list.width <= size.width && list.height > 100, list)
    await page.keyboard.press('Escape')
  }

  // 색 고르는 창은 서서히 나타나고, 다 나타나면 제자리에 있다
  const shown = `(e => e ? Number(getComputedStyle(e).opacity) * 100 : 0)(document.querySelector('.color-window'))`
  const fading = await track(shown, () => button('글자색'))
  t('색 고르는 창이 서서히 나타남', glides(fading) && fading.at(-1) === 100, fading)
  const color = await page.locator('.color-window').boundingBox()
  const { height } = page.viewportSize()
  t('창이 화면 안에 있음', color.width === 256 && color.y >= 0 && color.y + color.height <= height, color)
  await page.keyboard.press('Escape')

  // 토글은 가리키면 선이 진해진다
  await page.evaluate(() => S.select(['a']))
  const lock = page.getByRole('switch', { name: '잠금', exact: true })
  const rail = () => lock.locator('i').evaluate(e => getComputedStyle(e).backgroundColor)
  await away()
  await wait(300)
  const calm = await rail()
  await lock.hover()
  await wait(300)
  t('토글을 가리키면 반응함', (await rail()) !== calm, calm)
}
