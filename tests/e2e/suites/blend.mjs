/** 일반 사진의 혼합 */
export default async ({ page, t, reset, choose, el, near, at, wait, unfold }) => {
  await reset(`
    const paint = fill => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 60 })
      const paper = canvas.getContext('2d')
      paper.fillStyle = fill
      paper.fillRect(0, 0, 60, 60)
      return canvas.toDataURL()
    }
    s.bg = '#ff8000'
    s.els.push(
      C.image(300, 300, 480, 480, { id: 'a', src: paint('#808080') }),
      C.image(0, 0, 200, 200, { id: 'b' }))`)
  const seen = async () => {
    const { x, y } = await at(540, 540)
    const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
    return page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const paper = document.createElement('canvas').getContext('2d')
      paper.drawImage(image, 0, 0)
      return [...paper.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }, shot.toString('base64'))
  }
  const looks = async (...rgb) => (await seen()).every((v, i) => near(v, rgb[i], 4))
  const field = page.getByRole('combobox', { name: '혼합' })
  await page.evaluate(() => S.select(['b']))
  t('빈 사진 칸에는 혼합이 없음', (await field.count()) === 0)
  await page.evaluate(() => S.select(['a']))
  t('처음에는 섞지 않음', await looks(128, 128, 128), await seen())
  await unfold()
  await field.click()
  await page.locator('.options:not(.leaving) [role=option][data-value=multiply]').hover()
  t('가리키면 바로 섞여 보임', await looks(128, 64, 0), await seen())
  await page.keyboard.press('Escape')
  t('닫으면 원래대로', !(await el('a')).blend && (await looks(128, 128, 128)), await seen())
  await choose('혼합', 'multiply')
  t('고르면 바탕과 섞임', await looks(128, 64, 0), await seen())
  await page.evaluate(() => S.commit({ ...S.slide(), els: S.slide().els.map(e => ({ ...e, opacity: 0.5 })) }))
  t('투명도와 함께', await looks(192, 96, 0), await seen())
  await page.keyboard.press('Control+z')
  // 사진 위로 덮는 오버레이는 섞이지 않고 바탕과 같은 색으로 이어진다
  await page.evaluate(() => S.commit({ ...S.slide(), bgTo: '#4080c0', bgOver: true, bgReach: 100 }))
  await wait(50)
  // 바탕의 반쯤 번진 색(160, 128, 96)에 곱한 뒤 오버레이를 반만큼 덮은 색
  t('오버레이는 섞은 사진 위로', await looks(72, 96, 120), await seen())
}
