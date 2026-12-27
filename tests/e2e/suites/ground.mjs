/** 바탕 네 가지: 흰색, 연한, 어두운, 메인색 */
const INKS = ['ink', 'sub', 'mainText']
const FACES = ['paper', 'field', 'card', 'soft', 'tint', 'fade']

export default async ({ page, t, reset, tab, wait, left, button }) => {
  await reset('')
  await page.evaluate(() => openStarter())
  const doc = () => page.evaluate(() => S.get().doc)
  /** 슬라이드마다 화면에 칠해진 바탕의 밝기(0~255) */
  const lights = async () => {
    // 아래 목록의 그림은 한가할 때 다시 그려진다
    await wait(300)
    return page.evaluate(() =>
      [...document.querySelectorAll('.editor .slide > .ground')].map(e => {
        const [r, g, b] = getComputedStyle(e)
          .backgroundColor.match(/[\d.]+/g)
          .map(Number)
        return (r + g + b) / 3
      })
    )
  }
  await page.evaluate(() => S.select([]))
  await button('공통')
  await tab('바탕', '흰색', left)
  t('모든 슬라이드가 흰색', (await lights()).every(v => v === 255) && (await lights()).length > 5, await lights())
  await tab('바탕', '어두운', left)
  t(
    '모든 슬라이드가 어두워짐',
    (await lights()).every(v => v < 60),
    await lights()
  )
  await page.keyboard.press('Control+z')
  t('되돌리기 한 번에 모두 돌아감', (await doc()).theme.ground === 'white')

  // 직접 고른 바탕색은 바탕을 바꾸면 사라진다
  await page.evaluate(() => A.setBackground('#ffcc00', 'all'))
  await tab('바탕', '어두운', left)
  t(
    '고른 색 대신 어두운 바탕',
    (await lights()).every(v => v < 60) && (await doc()).slides.every(s => s.bg.startsWith('var'))
  )
  await page.evaluate(() => A.applyLayout('habits'))
  t(
    '레이아웃을 바꿔도 어두운 바탕',
    (await lights()).every(v => v < 60),
    await lights()
  )
  await button('바탕 기본값으로', left)
  t('되돌리면 연한 바탕', (await doc()).theme.ground === 'pale')

  // 메인색을 바탕에 깐다
  await tab('바탕', '메인', left)
  const grounds = () =>
    page.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('.editor .slide > .ground')].map(e => getComputedStyle(e).backgroundColor)
      )
    ])
  await wait(300)
  t('모든 슬라이드의 바탕이 메인색', (await grounds()).join() === 'rgb(43, 100, 150)', await grounds())
  await page.evaluate(() => A.setTheme({ main: '#7a3e8e' }))
  await wait(300)
  t('메인색을 바꾸면 바탕도 바뀜', (await grounds()).join() === 'rgb(122, 62, 142)', await grounds())

  // 글자와 그 뒤에 놓이는 면의 명도 대비
  for (const [ground, least] of [
    ['white', 4.5],
    ['pale', 4.5],
    ['dark', 4.5],
    ['main', 3]
  ])
    for (const main of ['#2b6496', '#3a3f45', '#f2c14e', '#329898']) {
      const faint = await page.evaluate(
        async ([look, inks, faces, least]) => {
          await A.setTheme(look)
          await new Promise(requestAnimationFrame)
          const css = getComputedStyle(document.querySelector('[data-slide]'))
          const luminance = name => {
            const hex = css.getPropertyValue(`--c-${name}`)
            const [r, g, b] = [1, 3, 5]
              .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
              .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          const contrast = (a, b) => {
            const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
            return (hi + 0.05) / (lo + 0.05)
          }
          const pairs = inks.flatMap(ink => faces.map(face => [ink, face, least]))
          return [...pairs, ['onMain', 'main', 2.5], ['onShade', 'shade', 4.5]].filter(
            ([a, b, min]) => contrast(a, b) < min
          )
        },
        [{ ground, main }, INKS, FACES, least]
      )
      t(`${ground} ${main}: 글자가 읽힘`, !faint.length, faint)
    }

  // 로고 색은 바탕이 아니라 로고 뒤에 보이는 것을 따른다
  await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 40 })
    const logo = { src: canvas.toDataURL(), w: 200, h: 40 }
    await A.setTheme({ ground: 'dark', logo, logoStyle: { tone: 'auto', place: 'bottom' } })
    await A.applyLayout('causes')
  })
  const white = want =>
    page
      .waitForFunction(
        want => {
          const { id } = S.slide().els.find(e => e.slot === 'logo')
          const { filter } = document.querySelector(`[data-slide] [data-el="${id}"] img`).style
          return filter.includes('invert(1)') === want
        },
        want,
        { timeout: 2000 }
      )
      .then(
        () => true,
        () => false
      )
  t('어두운 바탕에서는 흰 로고', await white(true))
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 10, height: 10 })
    const c = canvas.getContext('2d')
    c.fillStyle = '#eeeeee'
    c.fillRect(0, 0, 10, 10)
    const photo = C.image(0, 700, 1080, 380, { id: 'p', src: canvas.toDataURL() })
    S.commit({ ...S.slide(), els: [photo, ...S.slide().els] })
  })
  t('어두운 바탕이라도 밝은 사진 위에서는 어두운 로고', await white(false))
  await page.evaluate(() => A.setTheme({ logoStyle: { tone: 'original' } }))
  const tone = await page.evaluate(() => S.slide().els.find(e => e.slot === 'logo').logoTone)
  t('원본을 고르면 바탕이 어두워도 원본', tone === 'original', tone)
}
