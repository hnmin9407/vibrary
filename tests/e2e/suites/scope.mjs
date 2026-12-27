/** 왼쪽 공통은 모든 슬라이드에, 오른쪽은 지금 슬라이드에만 */
export default async ({ page, t, reset, tab, wait, ready, button, left, props, paint, choose, unfold }) => {
  await reset('')
  await page.evaluate(() => openStarter())
  const doc = () => page.evaluate(() => S.get().doc)
  const rest = async test => (await doc()).slides.slice(1).every(test)
  const every = async test => (await doc()).slides.every(test)
  const first = async () => (await doc()).slides[0]
  const goFirst = () =>
    page.evaluate(() => {
      S.goTo(S.get().doc.slides[0].id)
      S.select([])
    })
  await goFirst()
  await button('공통')

  // 지금 슬라이드만
  const before = (await doc()).slides
  await tab('바탕', '어두운', props)
  t('오른쪽: 지금 슬라이드만 어두움', (await first()).look?.ground === 'dark' && (await rest(s => !s.look)))
  t('공통의 바탕은 그대로', (await doc()).theme.ground === 'pale')
  const chosen = panel => panel.getByRole('group', { name: '바탕', exact: true }).locator('[aria-pressed=true]')
  t('두 패널이 저마다의 값을 보임', (await chosen(left).textContent()) === '연한', await chosen(left).textContent())
  t('오른쪽에는 지금 슬라이드의 값', (await chosen(props).textContent()) === '어두운')
  const shade = panel =>
    panel
      .locator('.palette i')
      .first()
      .evaluate(e => getComputedStyle(e).backgroundColor)
  t('색 견본도 저마다', (await shade(left)) !== (await shade(props)), await shade(left))
  await paint('메인색', '#B5476A', props)
  await tab('무드', '얇은 선', props)
  await page.waitForFunction(() => S.get().doc.slides[0].look?.mood === 'line')
  await choose('제목 글꼴', 'Noto Serif KR', props)
  await page.waitForFunction(() => S.get().doc.slides[0].look?.titleFont === 'Noto Serif KR')
  t('메인색도 지금 슬라이드만', (await first()).look.main === '#b5476a' && (await doc()).theme.main !== '#b5476a')
  t('다른 슬라이드는 그대로', await rest((s, i) => JSON.stringify(s) === JSON.stringify(before[i + 1])))

  await wait(900)
  await page.reload()
  await ready()
  t('새로 고쳐도 한 장의 디자인이 남음', (await first()).look?.mood === 'line')

  // 되돌리면 공통을 따른다
  await goFirst()
  await button('공통')
  await button('바탕 기본값으로', props)
  t('오른쪽에서 되돌리면 공통을 따름', !('ground' in (await first()).look), (await first()).look)

  // 공통에서 바꾸면 따로 정한 값도 똑같아진다
  await tab('무드', '기본', left)
  await page.waitForFunction(() => !S.get().doc.slides[0].look?.mood)
  await paint('메인색', '#1F6F5C', left)
  const font = left.getByRole('combobox', { name: '제목 글꼴', exact: true })
  t('한 장만 글꼴이 다르면 여러 글꼴로', (await font.textContent()).includes('여러 글꼴'), await font.textContent())
  await choose('제목 글꼴', '', left)
  await page.waitForFunction(() => !S.get().doc.slides[0].look)
  t('공통: 모든 슬라이드가 같아짐', (await every(s => !s.look)) && (await doc()).theme.main === '#1f6f5c')
  const same = await page.evaluate(() => {
    const { doc } = S.get()
    const s = doc.slides[0]
    const { els } = L.layoutSlide(s.layout, L.contentOf(s), S.envOf(doc))
    return els.every((e, i) => Math.abs(e.x - s.els[i].x) < 1 && Math.abs(e.y - s.els[i].y) < 1)
  })
  t('무드를 되돌린 슬라이드도 제자리', same)

  // 바탕색, 오버레이, 바탕 이미지
  const value = (panel, label) => panel.getByRole('button', { name: label, exact: true }).locator('b').textContent()
  t('고치지 않은 바탕색은 기본', (await value(left, '바탕색')) === '기본 바탕색', await value(left, '바탕색'))
  await paint('바탕색', '#D64545', props)
  await paint('오버레이 색', '#D64545', props)
  await props.getByRole('slider', { name: '번짐' }).fill('40')
  await page.evaluate(() => A.setBackdrop('data:image/gif;base64,R0lGODlhAQABAAAAACw=', 'one'))
  const one = await first()
  t(
    '오른쪽: 바탕색, 오버레이, 바탕 이미지',
    one.bg === '#d64545' &&
      one.bgReach === 40 &&
      (await rest(s => s.bg !== '#d64545' && s.bgTo !== '#d64545' && !s.bgPhoto))
  )
  t('슬라이드마다 다른 색은 여러 색으로', (await value(left, '바탕색')) === '여러 색', await value(left, '바탕색'))
  await paint('바탕색', '연한 메인색', left)
  await paint('오버레이 색', '메인색', left)
  await left.getByRole('slider', { name: '번짐' }).fill('70')
  await page.evaluate(() => A.setBackdrop('data:image/gif;base64,R0lGODlhAQABAAAAACwA', 'all'))
  await unfold(left)
  await left.locator('.sec', { hasText: '사진 바꾸기' }).getByRole('slider', { name: '투명도' }).fill('30')
  t(
    '공통: 바탕색, 오버레이, 바탕 이미지',
    await every(
      s => s.bg === 'var(--c-tint)' && s.bgTo === 'var(--c-main)' && s.bgReach === 70 && s.bgPhoto.opacity === 30
    ),
    (await doc()).slides.map(s => [s.bg, s.bgTo, s.bgReach, s.bgPhoto?.opacity])
  )
  await button('바탕 이미지 지우기', left)
  await button('바탕 기본값으로', left)
  await button('오버레이 기본값으로', left)
  const restored = await page.evaluate(() =>
    S.get().doc.slides.every(s => s.bg === S.initial(s).bg && s.bgTo === S.initial(s).bgTo && !s.bgPhoto)
  )
  t('공통을 되돌리면 저마다의 처음 바탕으로', restored)
  await page.keyboard.press('Control+z')
  t('모두 되돌린 것도 한 단계', await every(s => s.bgTo === 'var(--c-main)'))
}
