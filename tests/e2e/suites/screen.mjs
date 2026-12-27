/** 화면에는 이름과 상태만 있고 설명 문장이 없는지 */
const SENTENCE = /(니다|세요|해요|하십시오)/

const CASES = {
  '선택 없음': [],
  글자: ['a'],
  도형: ['b'],
  사진: ['c'],
  '잠긴 요소': ['d'],
  '여러 개': ['a', 'b', 'c']
}
const MAKE = `s.els.push(
  C.text('글', 100, 100, { id: 'a' }), C.shape('rect', 100, 300, 200, 200, { id: 'b' }),
  C.image(400, 300, 200, 200, { id: 'c' }), C.shape('rect', 700, 300, 200, 200, { id: 'd', locked: true }))`

export default async ({ page, t, reset, button, at, wait, ready }) => {
  /** 슬라이드 내용을 뺀 화면의 글, 단추 이름, 풍선 도움말 */
  const words = () =>
    page.evaluate(() => {
      const outside = e => !e.closest('.slide')
      const all = [...document.querySelectorAll('#root *')].filter(outside)
      const own = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent)
      return all
        .flatMap(e => [...own(e), e.title, e.dataset.tip, e.ariaLabel, e.getAttribute('placeholder')])
        .filter(Boolean)
    })
  const check = async label => {
    const found = (await words()).filter(w => SENTENCE.test(w))
    t(`${label}: 설명 문장 없음`, !found.length, found)
  }
  await reset('')
  const size = page.viewportSize()
  for (const width of [940, 1080, 1366]) {
    await page.setViewportSize({ width, height: 760 })
    await wait(100)
    const right = (await page.getByRole('button', { name: '크게 보기' }).boundingBox()).x + 34
    t(`폭 ${width}: 도구 줄이 잘리지 않음`, right <= width, right)
    const panel = await page.locator('.props').boundingBox()
    t(`폭 ${width}: 오른쪽 패널이 잘리지 않음`, panel.x + panel.width <= width, panel)
  }
  await page.setViewportSize(size)
  await check('빈 슬라이드')
  await reset(MAKE)
  for (const [label, units] of Object.entries(CASES)) {
    await page.evaluate(u => S.select(u, true), units)
    await check(label)
  }
  for (const name of ['추가', '공통', '레이어', '바꾸기']) {
    await button(name)
    await check(`${name} 화면`)
  }
  await button('슬라이드 추가')
  await page.locator('.popup').waitFor()
  await wait(400)
  await check('레이아웃 고르는 화면')
  await page.keyboard.press('Escape')
  await page.locator('.popup').waitFor({ state: 'detached' })
  await button('레이어')
  await page.evaluate(() => S.select([]))
  await page.evaluate(() => {
    for (let i = 0; i < 12; i++) S.addSlide({ ...S.slide(), id: `many${i}` })
  })
  await wait(200)
  const rect = selector => page.locator(selector).first().boundingBox()
  const [strip, work, shown, current] = [
    await rect('.strip'),
    await rect('.work'),
    await rect('.page'),
    await rect('.th[aria-current=true]')
  ]
  t('슬라이드가 많아도 목록이 편집 영역 안에 있음', strip.x >= work.x && strip.x + strip.width <= work.x + work.width)
  t('슬라이드 목록이 편집할 슬라이드를 가리지 않음', shown.y + shown.height <= strip.y)
  t('지금 슬라이드가 목록 안에 보임', current.x >= strip.x && current.x + current.width <= strip.x + strip.width)
  const left = () => page.locator('.slides').evaluate(list => list.scrollLeft)
  const state = () => page.evaluate(() => S.get().cur + S.get().doc.slides.map(s => s.id))
  const [leftBefore, stateBefore] = [await left(), await state()]
  const y0 = strip.y + strip.height / 2
  const x0 = strip.x + strip.width / 2
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  await page.mouse.move(x0 + 150, y0, { steps: 6 })
  await page.mouse.up()
  t('목록을 끌면 옆으로 넘어감', Math.abs(leftBefore - (await left()) - 150) <= 2, [leftBefore, await left()])
  t('넘겨 보는 동안 슬라이드와 순서가 그대로', (await state()) === stateBefore)
  await page.evaluate(() => S.select([]))
  await button('바탕색')
  await check('색 고르는 창')
  const { x, y, width, height } = await page.locator('.color-window').boundingBox()
  t('색 고르는 창이 화면 안에 있음', x >= 0 && y >= 0 && x + width <= size.width && y + height <= size.height)
  await page.keyboard.press('Escape')
  t('Esc로 색 고르는 창 닫기', !(await page.locator('.color-window').isVisible()))
  const focused = () => page.evaluate(() => document.activeElement.ariaLabel)
  const field = page.getByRole('button', { name: '바탕색', exact: true })
  await field.focus()
  await page.keyboard.press('Enter')
  await page.locator('.color-window').getByRole('button', { name: '닫기' }).focus()
  await page.keyboard.press('Escape')
  await wait(50)
  t('창을 닫으면 초점이 칸으로 돌아옴', (await focused()) === '바탕색', await focused())
  const faint = await page.evaluate(() => {
    const mute = getComputedStyle(document.querySelector('.sec h3 svg')).color
    const own = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    return [...document.querySelectorAll('#root *')]
      .filter(e => !e.closest('.slide') && own(e) && getComputedStyle(e).color === mute)
      .map(e => e.textContent)
  })
  t('글자에는 흐린 색을 쓰지 않음', !faint.length, faint)
  const tip = page.getByRole('tooltip')
  const zoomIn = page.getByRole('button', { name: '크게 보기' })
  await zoomIn.hover()
  await wait(700)
  const [tipBox, zoomBox] = [await tip.boundingBox(), await zoomIn.boundingBox()]
  t('단추를 가리키면 이름이 보임', (await tip.textContent()) === '크게 보기')
  t('툴팁이 단추 아래, 화면 안에 있음', tipBox.y > zoomBox.y + zoomBox.height && tipBox.x + tipBox.width <= size.width)
  await page.mouse.down()
  t('누르면 툴팁이 사라짐', !(await tip.count()))
  await page.mouse.up()
  await page.getByRole('button', { name: '슬라이드 추가' }).hover()
  const [addTip, add] = [await tip.boundingBox(), await rect('.add')]
  t('아래에 자리가 없으면 위에 나옴', addTip.y + addTip.height < add.y, [addTip, add])
  await page.mouse.move(700, 300)
  t('벗어나면 툴팁이 사라짐', !(await tip.count()))
  t('브라우저 툴팁을 쓰지 않음', !(await page.locator('#root [title]').count()))
  const mode = () => page.evaluate(() => document.documentElement.dataset.mode)
  await button('어두운 화면', page.locator('.editor'))
  await page.reload()
  await ready()
  t('어두운 화면을 기억함', (await mode()) === 'dark')
  await button('밝은 화면', page.locator('.editor'))
  t('밝은 화면으로', (await mode()) === 'light')
  await reset(MAKE)
  await page.evaluate(() => S.select(['a']))
  const p = await at(110, 115)
  await page.mouse.click(p.x, p.y, { button: 'right' })
  await check('오른쪽 클릭 메뉴')
  await page.keyboard.press('Escape')
  await page.evaluate(() => S.select(['d'], true))
  await page.keyboard.press('Delete')
  await wait(50)
  t('잠긴 것을 지우려 하면 알림', (await page.locator('.toast').textContent()) === '잠긴 요소')
  await check('알림')

  const sizes = await page
    .locator('.rail button')
    .evaluateAll(all => all.map(e => `${e.offsetWidth} ${e.offsetHeight}`))
  t('화면 전환 단추도 메뉴와 같은 크기', new Set(sizes).size === 1, sizes)
}
