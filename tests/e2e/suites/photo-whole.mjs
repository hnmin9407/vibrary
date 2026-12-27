/** 사진을 칸보다 작게 줄이면 칸에 맞추느라 잘린 부분까지 드러난다 */
export default async ({ page, t, reset, at, wait, unfold }) => {
  await reset('')
  // 위는 빨강, 가운데는 초록, 아래는 파랑인 세로로 긴 사진
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 100, height: 400 })
    const paper = canvas.getContext('2d')
    for (const [i, color] of ['#ff0000', '#00ff00', '#00ff00', '#0000ff'].entries()) {
      paper.fillStyle = color
      paper.fillRect(0, i * 100, 100, 100)
    }
    const image = C.image(200, 200, 400, 400, { id: 'p', src: canvas.toDataURL() })
    A.insert({ els: [image], groups: {}, unit: 'p' })
  })
  const colorAt = async (x, y) => {
    const spot = await at(x, y)
    const shot = await page.screenshot({ clip: { x: Math.round(spot.x), y: Math.round(spot.y), width: 1, height: 1 } })
    return page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const paper = document.createElement('canvas').getContext('2d')
      paper.drawImage(image, 0, 0)
      const [r, g, b] = paper.getImageData(0, 0, 1, 1).data
      return ['빨강', '초록', '파랑'][[r, g, b].indexOf(Math.max(r, g, b))]
    }, shot.toString('base64'))
  }
  const ends = async () => {
    await page.evaluate(() => S.select([]))
    await wait(150)
    return [await colorAt(400, 215), await colorAt(400, 585)].join()
  }
  t('꽉 채우면 위아래가 잘림', (await ends()) === '초록,초록', await ends())
  await page.evaluate(() => S.select(['p'], true))
  await unfold()
  await page.getByRole('slider', { name: '사진 크기' }).fill('25')
  t('줄이면 원본의 위아래 끝까지 보임', (await ends()) === '빨강,파랑', await ends())
}
