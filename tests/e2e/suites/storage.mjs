/** 예전 형식으로 저장한 작업 열기, 저장하지 못할 때 알리기 */
export default async ({ page, t, wait, ready }) => {
  /** 저장되어 있던 작업인 것처럼 넣고 다시 연다 */
  const reopen = async doc => {
    await page.evaluate(async doc => {
      const db = await new Promise(resolve => {
        const request = indexedDB.open('blog-studio')
        request.onsuccess = () => resolve(request.result)
      })
      const work = db.transaction('kv', 'readwrite')
      work.objectStore('kv').put(doc, 'draft')
      await new Promise(resolve => (work.oncomplete = resolve))
      db.close()
    }, doc)
    await page.reload()
    await ready()
  }
  const BIG = { item: 42, body: 32 }
  /** 예전 여백, 글자 크기, 로고 자리로 만든 슬라이드들 */
  const oldSlides = (ids, { fs = {}, logo = null, up = true } = {}) =>
    page.evaluate(
      ([ids, fs, logo, up]) => {
        const { doc } = S.get()
        const env = S.envOf({ ...doc, theme: { ...doc.theme, logo } })
        const { text } = env.mood
        const step = name => ({ ...text[name], fs: fs[name] ?? text[name].fs })
        const logoRow = { top: { edge: 72, gap: 28 }, bottom: { edge: 60, gap: 40 } }
        const mood = {
          ...env.mood,
          margin: 97,
          edge: 86,
          logoRow,
          text: { ...text, item: step('item'), body: step('body') }
        }
        const logoAt = l => l.logo ?? (['signs', 'device'].includes(l.id) ? 'topLeft' : 'topRight')
        return L.LAYOUTS.filter(l => !ids || ids.includes(l.id)).map(l =>
          L.layoutSlide(L.defaultRef(l.id), l.sample, { ...env, mood, logoAt: up ? logoAt : undefined })
        )
      },
      [ids, fs, logo, up]
    )
  const current = () => page.evaluate(() => S.get().doc)

  const theme = await page.evaluate(() => CONFIG.DEFAULT_THEME)
  const text = await page.evaluate(() =>
    C.text('예전 글', 100, 100, { id: 'old', slot: 'title', color: 'var(--c-pointText)' })
  )
  const layout = { id: 'photo-over', variant: 'card' }
  const first = { id: 's', bg: 'var(--c-deep)', els: [text], groups: {}, layout, spare: {} }
  await reopen({ v: 2, w: 1080, h: 1080, theme: { ...theme, mood: 'magazine', point: '#c2552d' }, slides: [first] })
  const opened = await page.evaluate(() => S.get().doc)
  t('없어진 무드는 기본으로', opened.v === 14 && opened.theme.mood === 'basic', opened.theme)
  await page.evaluate(() => S.select(['old'], true))
  const back = page.getByRole('button', { name: '위치와 크기 기본값으로' })
  const x = page.getByRole('textbox', { name: 'X', exact: true })
  await x.press('Shift+ArrowUp')
  await back.click()
  t(
    '예전 글은 열었을 때의 자리로 되돌림',
    (await page.evaluate(() => S.slide().els[0].x)) === 100 && !(await back.count())
  )
  t('없어진 색은 보이던 색 그대로', opened.slides[0].els[0].color === '#c2552d', opened.slides[0].els[0].color)
  await page.evaluate(() => A.applyLayout('causes'))
  const els = await page.evaluate(() => S.slide().els.map(e => e.id))
  t('레이아웃을 바꿔도 예전 글이 남음', els.includes('old') && els.length > 10, els.length)

  const unlocked = await current()
  for (const s of unlocked.slides) for (const e of s.els) e.locked = false
  await reopen({ ...unlocked, v: 3 })
  t(
    '예전 작업은 레이아웃 요소만 잠김',
    await page.evaluate(() => S.slide().els.every(e => !!e.locked === !!e.slot) && S.slide().els.some(e => e.slot))
  )

  // 로고가 맨 위 가장자리에 붙어 있던 작업
  const [slide] = await oldSlides(['causes'], { fs: BIG })
  const title = slide.els.find(e => e.slot === 'title')
  title.x += 30
  const logo = { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=', w: 400, h: 80 }
  slide.els.push(
    await page.evaluate(
      src => C.image(763, 22, 220, 44, { id: 'logo', slot: 'logo', logo: true, src, locked: true }),
      logo.src
    )
  )
  await reopen({ ...(await current()), v: 5, theme: { ...theme, logo }, slides: [slide] })
  const now = await page.evaluate(() => ({
    logo: S.slide().els.filter(e => e.slot === 'logo'),
    title: S.slide().els.find(e => e.slot === 'title'),
    start: [...S.initial().els.values()].find(e => e.slot === 'title')
  }))
  t('예전 로고를 새 자리로 옮김', now.logo.length === 1 && now.logo[0].y === 1000, now.logo)
  t('직접 옮긴 만큼은 그대로', now.title.y === now.start.y && now.title.x === now.start.x + 30, now)
  await page.evaluate(() => A.setTheme({ logo: null }))

  // 설명과 항목의 글자가 더 크던 작업
  const slides = await oldSlides(null, { fs: BIG })
  slides[0].els.find(e => e.slot === 'sub').fs = 50
  await reopen({ ...(await current()), v: 6, slides })
  const staleLayouts = () =>
    page.evaluate(() => {
      const { doc } = S.get()
      const shape = s => s.els.map(e => [e.slot, e.x, e.y, e.w, e.h, e.fs, e.ls])
      const near = (a, b) => a.every((v, i) => (typeof v === 'number' ? Math.abs(v - b[i]) < 0.1 : v === b[i]))
      return doc.slides.slice(1).flatMap(s => {
        const fresh = shape(L.layoutSlide(s.layout, L.layoutOf(s.layout.id).sample, S.envOf(doc)))
        return shape(s).every((e, i) => near(e, fresh[i])) ? [] : [s.layout.id]
      })
    })
  let stale = await staleLayouts()
  t('예전 글자 크기로 만든 모든 레이아웃을 새 크기로', !stale.length, stale)
  t(
    '직접 바꾼 크기는 그대로',
    await page.evaluate(() => S.get().doc.slides[0].els.find(e => e.slot === 'sub').fs === 50)
  )

  // 로고가 모두 위에 있던 작업
  await reopen({ ...(await current()), v: 7, theme: { ...theme, logo }, slides: await oldSlides(null, { logo }) })
  stale = await staleLayouts()
  t('위에 있던 로고와 내용을 새 자리로', !stale.length, stale)
  await page.evaluate(() => A.setTheme({ logo: null }))

  // 여백이 더 넓던 작업
  const wide = await oldSlides(null, { logo, up: false })
  await reopen({ ...(await current()), v: 8, theme: { ...theme, logo }, slides: wide })
  stale = await staleLayouts()
  t('넓던 여백을 새 여백으로', !stale.length, stale)
  await page.evaluate(() => A.setTheme({ logo: null }))

  // 장비 사진이 목록에 닿지 않고 옆에 선이 있던 작업
  for (const mood of ['basic', 'line']) {
    await page.evaluate(mood => A.setTheme({ mood }), mood)
    const apart = await page.evaluate(() => {
      const { doc } = S.get()
      const env = S.envOf(doc)
      const s = L.layoutSlide(L.defaultRef('device'), L.layoutOf('device').sample, env)
      if (env.mood.arrangement === 'cards') s.els.find(e => e.slot === 'photo').h -= env.mood.gap
      else s.els.push(C.line(604.5, 0, 0, 454, { slot: 'column', sw: 1 }))
      return { ...doc, v: 9, slides: [s] }
    })
    await reopen(apart)
    const [now, fresh] = await page.evaluate(() => {
      const shape = s => s.els.map(e => [e.slot, e.x, e.y, e.w, e.h].join()).join(' ')
      const s = S.slide()
      return [s, L.layoutSlide(s.layout, L.contentOf(s), S.envOf(S.get().doc))].map(shape)
    })
    t(`${mood}: 장비 사진을 새 자리로`, now === fresh, [now, fresh])
  }
  await page.evaluate(() => A.setTheme({ mood: 'basic' }))

  // 카드와 카드 바탕의 색 이름이 따로 없던 작업
  const plain = await page.evaluate(() => {
    const { doc } = S.get()
    const slides = L.LAYOUTS.map(l => L.layoutSlide(L.defaultRef(l.id), l.sample, S.envOf(doc)))
    const old = JSON.stringify(slides)
      .replaceAll('var(--c-card)', 'var(--c-white)')
      .replaceAll('var(--c-field)', 'var(--c-soft)')
      .replaceAll('var(--c-fade)', 'var(--c-tint)')
    const { ground: _, ...theme } = doc.theme
    return { ...doc, v: 10, theme, slides: JSON.parse(old) }
  })
  await reopen(plain)
  const wrong = await page.evaluate(() => {
    const { doc } = S.get()
    const colors = s => [s.bg, s.bgTo, ...s.els.map(e => e.fill)].join()
    return doc.slides.filter(s => colors(s) !== colors(L.layoutSlide(s.layout, L.contentOf(s), S.envOf(doc))))
  })
  t(
    '카드와 바탕의 색에 새 이름을 줌',
    !wrong.length,
    wrong.map(s => s.layout.id)
  )
  t('바탕이 없던 작업은 연한 바탕', (await current()).theme.ground === 'pale')
  await page.evaluate(() => openStarter())

  // 로고의 색을 적어 두지 않던 작업
  await page.evaluate(logo => A.setTheme({ logo, ground: 'dark', logoStyle: { tone: 'auto' } }), logo)
  const bare = await current()
  const toneless = e => (e.slot === 'logo' ? { ...e, logoTone: undefined, opacity: 0.5 } : e)
  await reopen({ ...bare, v: 11, slides: bare.slides.map(s => ({ ...s, els: s.els.map(toneless) })) })
  const logos = () =>
    page.evaluate(() =>
      S.get()
        .doc.slides.map(s => s.els.find(e => e.slot === 'logo'))
        .map(e => [e.logoTone, e.opacity])
    )
  t(
    '색이 없던 로고도 정한 색을 따름',
    (await logos()).every(([tone]) => tone === 'auto'),
    await logos()
  )
  t('어두운 바탕은 그대로', (await current()).theme.ground === 'dark')
  await page.evaluate(() => A.setLogoStyle({ scale: 100, opacity: 80, tone: 'white' }, 'all'))
  t(
    '열고 나서 바꾼 색과 투명도도 따름',
    (await logos()).every(l => l.join() === 'white,0.8'),
    await logos()
  )
  await page.evaluate(() => openStarter())
  await page.evaluate(() => A.setTheme({ logo: null, ground: 'pale', logoStyle: {} }))

  // 목록의 위아래 선이 굵던 작업
  const ruled = await page.evaluate(() => {
    const { doc } = S.get()
    const slides = [...new Set(L.LAYOUTS.map(l => l.id))].map(id => L.layoutSlide({ id }, {}, S.envOf(doc)))
    const strong = e => e.type === 'line' && /^rule(Top|Bottom)?$|Rule$/.test(e.slot ?? '')
    return {
      ...doc,
      v: 12,
      slides: slides.map(s => ({ ...s, els: s.els.map(e => (strong(e) ? { ...e, sw: 5 } : e)) }))
    }
  })
  await reopen(ruled)
  const thick = await page.evaluate(() =>
    S.get().doc.slides.flatMap(s =>
      s.els.filter(e => e.type === 'line' && e.slot && e.sw === 5).map(e => [s.layout.id, e.slot])
    )
  )
  t('굵던 위아래 선이 얇아짐', JSON.stringify(ruled).includes('"sw":5') && !thick.length, thick)
  await page.evaluate(() => openStarter())

  // 사진을 덮는 색을 메인색으로 적던 작업
  const shaded = await page.evaluate(() => {
    const { doc } = S.get()
    const s = L.layoutSlide(L.defaultRef('stages'), L.layoutOf('stages').sample, S.envOf(doc))
    const old = JSON.stringify(s)
      .replaceAll('var(--c-shade)', 'var(--c-main)')
      .replaceAll('var(--c-onShade)', 'var(--c-onMain)')
    return { ...doc, v: 13, slides: [JSON.parse(old)] }
  })
  await reopen(shaded)
  const [renamed, made] = await page.evaluate(() => {
    const s = S.slide()
    const colors = s => s.els.map(e => [e.slot, e.tone, e.color].join()).join(' ')
    return [s, L.layoutSlide(s.layout, L.contentOf(s), S.envOf(S.get().doc))].map(colors)
  })
  t('사진을 덮는 색에 새 이름을 줌', renamed === made && renamed.includes('c-shade'), [renamed, made])
  await page.evaluate(() => openStarter())

  const problem = () => page.locator('.editor .problem').textContent()
  const change = () => page.evaluate(() => A.applyLayout('causes'))
  await wait(900)
  t('저장이 되면 헤더에 아무 글도 없음', (await problem()) === '')
  await page.evaluate(() => {
    window.put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = () => {
      throw new Error('full')
    }
  })
  await change()
  await wait(900)
  t('저장하지 못하면 알림', (await problem()) === '저장하지 못함')
  await page.evaluate(() => (IDBObjectStore.prototype.put = window.put))
  await change()
  await wait(900)
  t('다시 저장되면 알림이 사라짐', (await problem()) === '')
}
