/** 글 고치기 */
export default async ({ page, t, near, el, box, js, wait, at, click, drag, dbl, reset, paint }) => {
  await reset(`s.els.push(C.text('가나다라 마바사', 200, 300, { id: 'a', fs: 60 }))`)
  await dbl(300, 340)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await paint('글자색', '#D64545')
  await page.keyboard.press('Escape')
  {
    const h = (await el('a')).html
    t('고른 글자만 색 바꾸기', /<span style="color: #d64545">가나다<\/span>라/.test(h), h)
  }
  const marks = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-slide] [style*="--mark"]')]
        .map(e => {
          const c = getComputedStyle(e)
          return (
            e.textContent + '|' + /gradient\(rgba\(0, 0, 0, 0\) 50%/.test(c.backgroundImage) + '|' + c.backgroundColor
          )
        })
        .join()
    )
  await dbl(300, 340)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await paint('형광펜', '#FFF1A8')
  {
    const s = await page.evaluate(() => {
      const c = getComputedStyle(document.querySelector('[data-editing] [style]'), '::selection')
      return { bg: c.backgroundColor, sel: getSelection().toString() }
    })
    const alphaOf = css => Number(/([\d.]+)\)$/.exec(css)[1])
    t('선택한 채로 바뀐 색이 비쳐 보임', alphaOf(s.bg) === 0.2 && s.sel === '가나다', s)
  }
  await paint('글자색', '#1F6F5C')
  await paint('글자색', '#D64545')
  t(
    '선택을 풀지 않고 이어서 색 바꾸기',
    (await page.evaluate(() => getSelection().toString())) === '가나다' &&
      (await page.evaluate(() => /#d64545/.test(document.querySelector('[data-editing]').innerHTML)))
  )
  t('고치는 중에도 형광펜이 아래쪽 절반', /^가나다\|true\|rgba\(0, 0, 0, 0\)$/.test(await marks()), await marks())
  await page.keyboard.press('Escape')
  t(
    '형광펜 저장 뒤에도 같음',
    (await marks()).startsWith('가나다|true') && !/--mark/.test((await el('a')).html),
    await el('a')
  )
  await dbl(300, 340)
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await paint('형광펜', '없음')
  await page.keyboard.press('Escape')
  t('일부 형광펜 지우기', (await marks()) === '', await el('a'))
  await paint('형광펜', '#CFE8DC')
  t('전체 형광펜', /true/.test(await marks()))
  await paint('형광펜', '없음')
  t('전체 형광펜 지우기', (await marks()) === '' && /가나다/.test((await el('a')).html), await el('a'))
  await dbl(300, 340)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('둘째 줄')
  await click(900, 900)
  t('줄 바꿈', (await el('a')).html.endsWith('<br>둘째 줄'), await el('a'))
  t('바깥을 누르면 수정 끝', (await page.evaluate(() => S.get().editing)) === null)
  await dbl(300, 340)
  await page.keyboard.press('Control+a')
  await page.keyboard.type('아주 긴 글을 넣어도 슬라이드 밖으로 넘치지 않고 줄이 바뀌어야 합니다 정말로요')
  await page.keyboard.press('Escape')
  await wait(250)
  {
    const n = await box('a')
    t('긴 글은 슬라이드 안에서 줄 바꿈', n.x + n.w <= 1080 && n.h > 150, n)
  }
  await page.keyboard.press('Control+z')
  t('줄 바꿈 조정까지 한 단계', (await el('a')).hug === true && /둘째 줄/.test((await el('a')).html))
  await page.evaluate(() => S.select(['a']))
  {
    const x = (await box('a')).x
    await page.getByRole('button', { name: '가운데 정렬' }).click()
    await wait(60)
    t('정렬을 바꿔도 제자리', near((await box('a')).x, x, 1))
  }
  await dbl(300, 340)
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Delete')
  await page.keyboard.press('Escape')
  t('다 지우면 빈 요소가 남지 않음', !(await el('a')))
  await reset(`s.els.push(C.shape('rect', 300, 300, 200, 200, { id: 'a' }))`)
  await click(400, 400)
  await drag(400, 400, 600, 400, 'Alt')
  t(
    'Alt로 끌어 복제',
    (await page.evaluate(() =>
      S.slide()
        .els.map(e => Math.round(e.x))
        .join()
    )) === '300,500',
    await page.evaluate(() => S.slide().els.map(e => e.x))
  )
  {
    const p = await at(600, 400),
      q = await at(800, 800),
      a = await js()
    await page.mouse.move(p.x, p.y)
    await page.mouse.down()
    await page.mouse.move(q.x, q.y, { steps: 3 })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    t('끌다가 Esc로 취소', (await js()) === a)
  }
}
