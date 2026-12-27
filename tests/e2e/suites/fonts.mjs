/** 글꼴 높이와 한글 입력 */
export default async ({ page, t, el, wait, at, click, reset }) => {
  const missing = await page.evaluate(async () => {
    await CONFIG.loadHeld()
    const got = await Promise.all(
      CONFIG.FONTS.map(async ({ family }) => {
        const faces = await document.fonts.load(`400 40px "${family}"`, '가A').catch(() => [])
        return faces.length ? null : family
      })
    )
    return got.filter(Boolean)
  })
  t('목록의 글꼴을 모두 받을 수 있음', !missing.length, missing)
  const count = await page.evaluate(() => CONFIG.FONTS.length)
  for (const lh of [1.05, 1.2, 1.35]) {
    await reset(
      "CONFIG.FONTS.forEach(({ family: f }, i) => s.els.push(C.text('<span style=\"background-color: #fff1a8\">세안 후 당김,<br>이유가 있어요 gy</span>', 60, 20 + i * 175, { id: 'f' + i, ff: f, fs: 60, fw: 700, lh: " +
        lh +
        ' })))'
    )
    await page.evaluate(() => document.fonts.ready)
    await wait(300)
    const r = await page.evaluate(() =>
      [...document.querySelectorAll('[data-slide] [data-el]')].map(d => {
        const m = d.querySelector('[style*="--mark"]'),
          q = [...m.getClientRects()].filter(x => x.width > 1),
          b = d.firstElementChild.getBoundingClientRect()
        return { over: q[0].bottom - q[1].top, out: Math.max(b.top - q[0].top, q[1].bottom - b.bottom), n: q.length }
      })
    )
    t(
      `줄 간격 ${lh}: 모든 글꼴이 줄끼리 겹치지 않고 테두리 안`,
      r.length === count && r.every(x => x.n === 2 && x.over < 0.6 && x.out < 0.6),
      r.filter(x => x.n !== 2 || x.over >= 0.6 || x.out >= 0.6)
    )
  }
  await reset("s.els.push(C.text('가나', 200, 300, { id: 'a', fs: 60 }))")
  // 목록의 이름은 저마다의 글꼴로 보인다
  await page.evaluate(() => S.select(['a']))
  const combo = page.getByRole('combobox', { name: '글꼴', exact: true })
  await combo.click()
  const plain = await page
    .locator('.options:not(.leaving) [role=option].sample')
    .evaluateAll(all =>
      all.filter(e => !getComputedStyle(e).fontFamily.includes(e.dataset.value)).map(e => e.textContent)
    )
  t('글꼴 이름을 그 글꼴로 보임', !plain.length && (await page.locator('.sample').count()) === count, plain)
  await page.keyboard.press('Escape')

  // 굵기 목록에는 글꼴 파일이 있는 굵기만 나온다
  const weight = page.getByRole('combobox', { name: '굵기', exact: true })
  const heavy = page.getByRole('button', { name: '굵게', exact: true })
  const wrong = []
  for (const family of await page.evaluate(() => CONFIG.FONTS.map(f => f.family))) {
    const real = await page.evaluate(family => {
      A.update(S.slide().els, { ff: family, fw: 700 })
      const ranges = [...document.fonts]
        .filter(f => f.family.replace(/["']/g, '') === family)
        .map(f => f.weight.replace('normal', '400').replace('bold', '700').split(' ').map(Number))
      return CONFIG.WEIGHTS.map(w => w.value).filter(w => ranges.some(([from, to = from]) => from <= w && w <= to))
    }, family)
    if (real.length === 1) {
      if (!(await weight.isDisabled()) || !(await heavy.isDisabled()))
        wrong.push([family, '굵기가 하나인데 고를 수 있음'])
      continue
    }
    await weight.click()
    const listed = await page.getByRole('option').evaluateAll(all => all.map(e => Number(e.dataset.value)))
    const chosen = await page.locator('.options:not(.leaving) [role=option][aria-selected=true]').count()
    await page.keyboard.press('Escape')
    if (listed.join() !== real.join() || chosen !== 1 || (await heavy.isDisabled()))
      wrong.push([family, listed, real, chosen])
  }
  t('굵기 목록에는 글꼴이 가진 굵기만', !wrong.length, wrong)
  await page.evaluate(() => A.update(S.slide().els, { ff: 'Eulyoo1945', fw: 500 }))
  t('없는 굵기는 실제로 그려지는 굵기로', (await weight.textContent()).includes('보통'), await weight.textContent())
  await heavy.click()
  t('가장 굵은 획이면 굵게가 켜짐', (await heavy.getAttribute('aria-pressed')) === 'true')
  await page.evaluate(() => S.select([]))
  {
    const p = await at(230, 340)
    await page.mouse.dblclick(p.x, p.y)
    await wait(50)
    await page.keyboard.press('End')
    const cdp = await page.context().newCDPSession(page)
    for (const s of ['ㄷ', '다', '달'])
      await cdp.send('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length })
    await cdp.send('Input.insertText', { text: '달' })
    await page.keyboard.press('Enter')
    await cdp.send('Input.imeSetComposition', { text: '라', selectionStart: 1, selectionEnd: 1 })
    await click(900, 900)
    t('조합 중에 바깥을 눌러도 글이 남음', (await el('a')).html === '가나달<br>라', await el('a'))
  }
}
