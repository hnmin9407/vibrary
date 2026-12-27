/** 로고의 크기, 위치, 색: 모든 슬라이드에 함께, 한 슬라이드만 다르게 */
const PLACES = ['왼쪽 위', '가운데 위', '오른쪽 위', '왼쪽 아래', '가운데 아래', '오른쪽 아래']

export default async ({ page, t, reset, button, left, props }) => {
  await reset('')
  await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 40 })
    await openStarter()
    await A.setTheme({ logo: { src: canvas.toDataURL(), w: 200, h: 40 } })
  })
  const logos = () => page.evaluate(() => S.get().doc.slides.map(s => s.els.find(e => e.slot === 'logo')))
  const every = async test => (await logos()).every(test)
  const pick = (panel, name) => panel.getByRole('button', { name, exact: true }).click()

  await button('공통')
  const start = await logos()
  const scale = left.getByRole('textbox', { name: '크기' })
  await scale.fill('150')
  await scale.press('Enter')
  await page.waitForFunction(w => S.slide().els.find(e => e.slot === 'logo').w > w, start[0].w)
  t('모든 로고의 크기', await every((l, i) => l.w === start[i].w * 1.5))
  for (const [i, name] of PLACES.entries()) {
    await pick(left, name)
    const placed = await every(l => {
      const x = [64, 540 - l.w / 2, 1080 - 64 - l.w][i % 3]
      return Math.abs(l.x - x) < 1 && (i < 3 ? l.y < 120 : l.y > 900)
    })
    t(`모든 로고를 ${name}로`, placed, await logos())
  }
  await pick(left, '밝게')
  t('모든 로고의 색', await every(l => l.logoTone === 'white'))
  t(
    '화면의 로고도 흰색',
    await page.evaluate(() =>
      [...document.querySelectorAll('.photo img')].some(i => i.style.filter.includes('invert(1)'))
    )
  )

  const setOpacity = async (panel, value) => {
    const field = panel.getByRole('textbox', { name: '투명도' })
    await field.fill(value)
    await field.press('Enter')
  }
  await setOpacity(left, '40')
  t('모든 로고의 투명도', await every(l => l.opacity === 0.4), await logos())

  await page.evaluate(() => S.select([S.slide().els.find(e => e.slot === 'logo').id], true))
  await setOpacity(props, '70')
  t('한 슬라이드의 투명도만', (await logos()).map(l => l.opacity).join() === '0.7,0.4,0.4,0.4,0.4')
  t('로고의 투명도 칸은 하나', (await props.getByRole('slider', { name: /투명도|진하기/ }).count()) === 1)
  await pick(props, '왼쪽 위')
  await pick(props, '어둡게')
  const [mine, ...rest] = await logos()
  t(
    '한 슬라이드의 로고만 다르게',
    mine.y < 120 && mine.logoTone === 'dark' && rest.every(l => l.y > 900 && l.logoTone === 'white')
  )
  await pick(props, '로고 기본값으로')
  t('되돌리면 공통 값을 따름', await every(l => l.y > 900 && l.logoTone === 'white' && l.opacity === 0.4))
  await page.keyboard.press('Control+z')
  t('한 번에 되돌린 것은 한 단계', (await logos())[0].logoTone === 'dark' && (await logos())[0].opacity === 0.7)
  await pick(props, '로고 기본값으로')
  await page.evaluate(() => S.select([]))
  await pick(props, '오른쪽 위')
  t(
    '로고를 고르지 않아도 그 슬라이드의 위치만',
    (await logos()).map(l => l.y < 120).join() === 'true,false,false,false,false'
  )
  await pick(props, '로고 기본값으로')
  t('따로 정한 값이 남지 않음', await page.evaluate(() => !Object.keys(S.slide().layout.logoStyle).length))
  await pick(props, '왼쪽 위')
  await pick(left, '왼쪽 위')
  await pick(left, '원본')
  t(
    '공통에서 바꾸면 따로 정한 슬라이드도 같아짐',
    await every(l => l.y < 120 && l.logoTone === 'original'),
    await logos()
  )

  await page.evaluate(() => A.applyLayout('causes'))
  await pick(left, '로고 기본값으로')
  t('공통 값도 기본으로', await page.evaluate(() => !Object.keys(S.get().doc.theme.logoStyle).length))

  // 자동: 로고 뒤의 밝기를 따른다
  await page.evaluate(() => S.commit({ ...S.slide(), els: S.slide().els.filter(e => e.slot === 'logo') }))
  await pick(left, '자동')
  const shows = async (label, want, change) => {
    await page.evaluate(new Function(`const s = S.slide(), logo = s.els.find(e => e.slot === 'logo'); ${change}`))
    const right = () =>
      page.waitForFunction(
        want => {
          const id = S.slide().els.find(e => e.slot === 'logo').id
          return (
            document.querySelector(`[data-slide] [data-el="${id}"] img`).style.filter.includes('invert(1)') === want
          )
        },
        want === '흰색',
        { timeout: 2000 }
      )
    t(
      `자동: ${label} ${want}`,
      await right().then(
        () => true,
        () => false
      )
    )
  }
  const photo = colors => `(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 100, height: 100 })
    const c = canvas.getContext('2d');
    ${JSON.stringify(colors)}.forEach((color, i) => ((c.fillStyle = color), c.fillRect(0, i * 50, 100, 50)))
    return canvas.toDataURL()
  })()`
  const put = colors => `S.commit({ ...s, els: [C.image(0, 0, 1080, 1080, { id: 'p', src: ${photo(colors)} }), logo] })`
  await shows('옅은 바탕에서는', '어두운색', '')
  await shows('어두운 바탕에서는', '흰색', "S.commit({ ...s, bg: '#101820' })")
  await shows('밝은 사진 위에서는', '어두운색', put(['#eeeeee', '#eeeeee']))
  await shows('어두운 사진 위에서는', '흰색', put(['#222222', '#222222']))
  await shows('아래만 밝은 사진에서는', '어두운색', put(['#222222', '#eeeeee']))
  await shows(
    '바탕 이미지가 로고 쪽에서 스며들면',
    '어두운색',
    `S.commit({ ...s, bg: '#f4f7fa', els: [logo], bgPhoto: { ...C.backdropPhoto(${photo(['#222222', '#222222'])}), fade: 'bottom' } })`
  )
  await page.keyboard.press('Control+z')
  await shows(
    '어두운 쪽으로 옮기면',
    '흰색',
    'S.commit({ ...s, els: s.els.map(e => (e === logo ? { ...e, y: 60 } : e)) })'
  )
  await shows(
    '밝은 사진을 어둡게 덮으면',
    '흰색',
    put(['#eeeeee', '#eeeeee']).replace("id: 'p',", "id: 'p', dark: 90,")
  )

  // 위에 얹으면 레이아웃은 로고가 없을 때와 같고, 로고는 바로 끌어서 옮긴다
  await pick(left, '로고 기본값으로')
  await page.evaluate(() => A.applyLayout('causes'))
  const body = () =>
    page.evaluate(() =>
      JSON.stringify(
        S.slide()
          .els.filter(e => e.slot && e.slot !== 'logo')
          .map(e => [e.slot, e.x, e.y, e.w, e.h])
      )
    )
  const bare = await page.evaluate(() => {
    const { doc } = S.get()
    const env = S.envOf({ ...doc, theme: { ...doc.theme, logo: null } })
    return JSON.stringify(
      L.build(S.slide().layout, L.contentOf(S.slide()), env).els.map(e => [e.slot, e.x, e.y, e.w, e.h])
    )
  })
  const parted = await body()
  t('로고 줄만큼 내용이 비켜남', parted !== bare)
  await pick(props, '위에 얹기')
  t('위에 얹으면 레이아웃은 그대로', (await body()) === bare, [await body(), bare])
  t('고른 슬라이드만', (await logos()).map(l => l.locked).join() === 'false,true,true,true,true')
  await pick(props, '자리 비우기')
  t('다시 비우면 처음처럼', (await body()) === parted && (await logos())[0].locked)
  await pick(left, '위에 얹기')
  t('공통에서는 모든 슬라이드에', await every(l => !l.locked))
  await pick(left, '로고 기본값으로')

  for (const mood of ['basic', 'line']) {
    const crowded = await page.evaluate(mood => {
      const { doc } = S.get()
      return ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'].flatMap(place => {
        const env = S.envOf({ ...doc, theme: { ...doc.theme, mood, logoStyle: { place } } })
        return L.LAYOUTS.flatMap(l => {
          const { els, tight } = L.build(L.defaultRef(l.id), l.sample, env)
          const logo = els.find(e => e.slot === 'logo')
          const over = els.filter(e => {
            const { w, h } = e.type === 'text' ? env.measure(e) : e
            const apart = e.x >= logo.x + logo.w || e.x + w <= logo.x || e.y >= logo.y + logo.h || e.y + h <= logo.y
            return (e.type === 'text' || e.type === 'icon') && !apart
          })
          return [...over.map(e => `${place} ${l.id} ${e.slot}`), ...(tight ? [`${place} ${l.id} 넘침`] : [])]
        })
      })
    }, mood)
    t(`${mood}: 어느 자리에 놓아도 글과 겹치지 않음`, !crowded.length, crowded)
  }
}
