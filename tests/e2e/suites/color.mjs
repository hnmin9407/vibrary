/** 색 고르는 창: 판과 띠를 끌기, 색 값 쓰기, 고른 글자에 쓰기 */
export default async ({ page, t, el, reset, click, dbl, button, left }) => {
  const dialog = page.locator('.color-window')
  /** 판이나 띠의 한 점에서 다른 점까지 끈다(0~1) */
  const drag = async (selector, from, to) => {
    // 창이 다 나타난 뒤에 잰다
    await dialog.evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)))
    const r = await page.locator(selector).boundingBox()
    const at = ([x, y]) => [r.x + r.width * x, r.y + r.height * y]
    await page.mouse.move(...at(from))
    await page.mouse.down()
    await page.mouse.move(...at(to), { steps: 6 })
    await page.mouse.up()
  }
  const alpha = dialog.getByRole('slider', { name: '투명도' })
  const ALPHA = '.color-window input[type=range]'
  await reset("s.els.push(C.shape('rect', 300, 300, 200, 200, { id: 'a', fill: '#ff0000' }))")
  await click(400, 400)
  await button('채우기')
  await drag('.hues', [0.05, 0.5], [2 / 3, 0.5])
  const [r, , b] = (await el('a')).fill.match(/\w\w/g).map(v => parseInt(v, 16))
  t('색상 띠를 끌어 파랑으로', r < 12 && b === 255, (await el('a')).fill)
  await drag('.shades', [0.5, 0.5], [0.5, 1.4])
  t('판을 아래 끝까지 끌면 검정', (await el('a')).fill === '#000000', (await el('a')).fill)
  await drag('.shades', [0.9, 0.9], [1.2, -0.2])
  t('검정을 거쳐도 색상이 남음', (await el('a')).fill.endsWith('ff'), (await el('a')).fill)
  await page.keyboard.press('Control+z')
  t('끌기 한 번은 한 단계', (await el('a')).fill === '#000000', (await el('a')).fill)
  await dialog.getByLabel('HEX').fill('12ab34')
  await page.keyboard.press('Enter')
  t('색 값 쓰기', (await el('a')).fill === '#12ab34')
  await dialog.getByLabel('HEX').fill('엉뚱한 값')
  await page.keyboard.press('Enter')
  t('잘못된 값은 무시', (await el('a')).fill === '#12ab34')

  // 투명도
  const css = () => page.evaluate(() => getComputedStyle(document.querySelector('[data-el="a"] .fill')).backgroundColor)
  await drag(ALPHA, [0.9, 0.5], [0.5, 0.5])
  t(
    '띠를 끌어 투명도',
    (await css()).endsWith(`${(await alpha.inputValue()) / 100})`) && Math.abs((await alpha.inputValue()) - 52) < 4,
    await css()
  )
  await page.keyboard.press('Control+z')
  t('투명도 끌기도 한 단계', (await el('a')).fill === '#12ab34', (await el('a')).fill)
  await dialog.getByRole('textbox', { name: '투명도' }).fill('30')
  await page.keyboard.press('Enter')
  t('투명도 쓰기', (await css()).endsWith('0.3)'), await css())
  await button('채우기 메인색')
  t('색을 바꿔도 투명도 유지', (await el('a')).fill === 'color-mix(in srgb, var(--c-main) 30%, transparent)')
  t('칸에 색 이름과 투명도', (await page.getByLabel('채우기', { exact: true }).textContent()).includes('메인색 30%'))
  const faded = await css()
  await page.evaluate(() => A.setTheme({ main: '#ff0000' }))
  t('메인색을 바꾸면 비치는 색도 따라감', (await css()) !== faded && (await css()).endsWith('0.3)'), await css())
  await page.evaluate(() => A.setTheme({ main: CONFIG.DEFAULT_THEME.main }))
  await button('닫기')
  t('닫기', !(await dialog.isVisible()))

  await reset("s.els.push(C.text('가나다라 마바사', 200, 300, { id: 'a', fs: 60 }))")
  await dbl(300, 340)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await button('글자색')
  await drag('.shades', [0.5, 0.5], [1.2, -0.2])
  t('끄는 동안에도 고른 글자 유지', (await page.evaluate(() => getSelection().toString())) === '가나다')
  await button('글자색')
  await page.keyboard.press('Escape')
  const { html } = await el('a')
  t('고른 글자에만 색 적용', /^<span style="color: #[0-9a-f]{6}">가나다<\/span>라 마바사$/.test(html), html)

  await reset("s.els.push(C.text('가나다라 마바사', 200, 300, { id: 'a', fs: 60 }))")
  await dbl(300, 340)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await button('형광펜')
  await button('형광펜 #CFE8DC')
  await drag(ALPHA, [0.9, 0.5], [0.4, 0.5])
  t(
    '투명도를 끌어도 고른 글자 표시',
    await page.evaluate(() => [...(CSS.highlights.get('picked') ?? [])].join() === '가나다')
  )
  const faint = `#cfe8dc ${await alpha.inputValue()}%`
  await button('형광펜')
  await page.keyboard.press('Escape')
  const marked = (await el('a')).html
  t(
    '고른 글자의 형광펜 투명도',
    faint !== '#cfe8dc 100%' &&
      marked === `<span style="background-color: color-mix(in srgb, ${faint}, transparent)">가나다</span>라 마바사`,
    marked
  )
  await dbl(300, 340)
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await page.keyboard.press('Escape')
  t('다시 고쳐도 투명도 유지', (await el('a')).html.includes(faint), (await el('a')).html)
  await page.evaluate(() => S.select([]))
  await button('공통')
  await button('메인색', left)
  t('메인색에는 투명도 없음', (await page.locator('.hues').count()) === 1 && !(await page.locator(ALPHA).count()))

  // 투명도를 목록에서 고른다
  await reset("s.els.push(C.shape('rect', 300, 300, 200, 200, { id: 'a', fill: '#ff0000' }))")
  await click(400, 400)
  await button('채우기')
  await button('투명도 고르기')
  const half = dialog.locator('[data-value="50"]')
  await half.hover()
  t('목록의 투명도를 가리키면 미리 보임', (await el('a')).fill.includes('50%'), (await el('a')).fill)
  await page.mouse.move(5, 5)
  t('벗어나면 원래 색', (await el('a')).fill === '#ff0000', (await el('a')).fill)
  await half.click()
  t('목록에서 투명도를 고름', (await el('a')).fill.includes('50%') && (await dialog.isVisible()), (await el('a')).fill)
}
