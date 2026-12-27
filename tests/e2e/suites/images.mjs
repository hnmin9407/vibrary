/** 여러 이미지의 모서리와 효과를 함께 바꾸기 */
export default async ({ page, t, reset, click, props, tab, choose, paint, unfold }) => {
  const make = `
    const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 40 })
    const src = canvas.toDataURL()
    s.els.push(
      C.image(100, 100, 300, 300, { id: 'a', src, radius: 10, blur: 4, gray: true, fade: 'left' }),
      C.image(500, 100, 300, 300, { id: 'b', src, radius: 40 }),
      C.image(100, 500, 300, 300, { id: 'c', radius: 40 }))`
  await reset(make)
  const both = () => page.evaluate(() => S.slide().els.slice(0, 2))
  const all = async test => (await both()).every(test)
  const number = name => props.getByRole('textbox', { name, exact: true })
  const enter = async (name, value) => {
    await number(name).fill(value)
    await number(name).press('Enter')
  }
  const gray = props.getByRole('switch', { name: '흑백' })
  const chosen = group => props.getByRole('group', { name: group, exact: true }).locator('[aria-pressed=true]').count()

  await click(250, 250)
  await page.keyboard.down('Shift')
  await click(650, 250)
  await page.keyboard.up('Shift')
  await unfold(props)
  t('두 이미지를 함께 고름', (await page.evaluate(() => S.get().sel.join())) === 'a,b')
  t(
    '서로 다른 값은 빈칸',
    (await number('모서리').inputValue()) === '' &&
      (await number('흐리게').inputValue()) === '' &&
      (await gray.getAttribute('aria-checked')) === 'mixed' &&
      (await chosen('스며들기')) === 0
  )
  t('같은 값은 그대로 보임', (await number('어둡게').inputValue()).startsWith('0') && (await chosen('둥근 쪽')) === 1)
  t('사진 바꾸기는 하나일 때만', !(await props.locator('.photo-field').count()))

  await enter('모서리', '24')
  await tab('둥근 쪽', '위', props)
  await enter('흐리게', '8')
  await enter('어둡게', '30')
  await tab('어두운 쪽', '아래', props)
  t('한쪽에서 덮으면 번짐을 쓸 수 있음', !(await number('번짐').isDisabled()))
  await enter('번짐', '40')
  t('번짐', await all(e => e.reach === 40), await both())
  const veil = () =>
    page.locator('[data-slide] [data-el="a"] .shade').evaluate(e => getComputedStyle(e).backgroundImage)
  t('색이 40% 높이까지만 번짐', (await veil()).includes('60%'), await veil())
  await tab('어두운 쪽', '전체', props)
  t('전체를 덮으면 번짐은 쓸 수 없음', await number('번짐').isDisabled())
  await tab('어두운 쪽', '아래', props)
  await paint('덮는 색', '메인색', props)
  await tab('스며들기', '오른쪽', props)
  await choose('혼합', 'multiply', props)
  await gray.click()
  t('모서리', await all(e => e.radius === 24 && e.corners === 'top'), await both())
  t(
    '효과',
    await all(e => e.blur === 8 && e.dark === 30 && e.shade === 'bottom' && e.tone && e.fade === 'right'),
    await both()
  )
  t('혼합과 흑백', await all(e => e.blend === 'multiply' && e.gray))
  t('고르지 않은 이미지는 그대로', await page.evaluate(() => S.slide().els[2].radius === 40 && !S.slide().els[2].blur))

  await enter('진하기', '50')
  t('투명도', await all(e => e.opacity === 0.5))
  await page.keyboard.press('Control+z')
  t('함께 바꾼 것은 되돌리기 한 단계', await all(e => e.opacity === 1))
  await props.getByRole('button', { name: '사진 기본값으로' }).click()
  t('카테고리의 모든 값을 함께 되돌림', await all(e => !e.blur && !e.dark && !e.gray && !e.fade), await both())
}
