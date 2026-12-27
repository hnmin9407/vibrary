/** 이미지 시작 시험에서 나눠 둔 것: 편집 화면에서 다시 그리기와 자르기 */

/** 그림이 든 작업의 편집 화면에서 시작한다. asked: 받은 요청들, reply: 다음 답을 정한다 */
export async function redraws({ page, t, button, ready, wait }, asked, reply) {
  const pick = at =>
    page.evaluate(i => {
      const s = S.get().doc.slides[i]
      S.goTo(s.id)
      S.select([s.els.find(e => e.type === 'image' && !e.logo).id])
    }, at)
  await pick(0)
  const right = page.locator('.redraw')
  await button('AI 생성')
  t(
    '앞서 쓴 프롬프트와 의견이 남아 있음',
    (await right.locator('p').allInnerTexts()).join('|') === '밝은 진료실|차분하게\n창가의 화분',
    await right.locator('p').allInnerTexts()
  )
  asked.length = 0
  const change = right.getByLabel('수정할 내용')
  await change.fill('더 밝게')
  await button('수정', right)
  await page.waitForFunction(() => document.querySelector('.redraw textarea').value === '')
  t(
    '편집 화면에서도 사진을 고침',
    asked[0].input[0].text.endsWith('더 밝게') && asked[0].input[1].type === 'image',
    asked
  )
  await page.evaluate(() => A.update([S.slide().els.find(e => e.type === 'image')], { src: null }))
  const note = right.getByLabel('추가 의견', { exact: true })
  await note.fill('노란 꽃')
  reply({ wait: 800 })
  asked.length = 0
  await button('생성')
  await right.getByRole('progressbar').waitFor()
  t('슬라이드의 사진 칸에도 움직임', (await page.locator('.page .thinking').count()) === 1)
  await pick(1)
  t('다른 칸은 따로', (await page.locator('.redraw').count()) === 0)
  await page.waitForFunction(() => S.get().doc.slides[0].els.find(e => e.type === 'image').src)
  t('옮겨 갔어도 그 칸에 들어감', /밝은 진료실[\s\S]*노란 꽃$/.test(asked[0].input), asked)
  await wait(1000)
  await page.reload()
  await ready()
  await pick(0)
  await button('AI 생성')
  t('의견을 기억함', (await right.locator('p').last().innerText()) === '노란 꽃')
  // 프롬프트가 없는 칸
  await page.evaluate(() => A.applyLayout('definition'))
  await page.evaluate(() => A.update([S.slide().els.find(e => e.type === 'image')], { ask: undefined }))
  await pick(0)
  asked.length = 0
  if (!(await right.count())) await button('AI 생성')
  await button('다시 생성')
  await page.waitForTimeout(1200)
  t('프롬프트가 없으면 슬라이드의 글로', /글의 제목: [\s\S]*울쎄라/.test(asked[0]?.input), asked)
}

/** 위아래의 배경만 잘라 낸다 */
export async function crops(page, t) {
  const sizes = await page.evaluate(async () => {
    const { crop } = await import('/src/imaging/crop.ts')
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 400 })
    const pen = canvas.getContext('2d')
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, 400, 400)
    pen.fillStyle = '#a33'
    pen.fillRect(100, 150, 200, 100)
    const src = canvas.toDataURL('image/png')
    return [await crop(src, 0), await crop(src, 0.5)].map(({ size }) => size)
  })
  t('메디컬 삽화의 위아래 여백을 자름', sizes[0].w === 400 && Math.abs(sizes[0].h - 140) < 6, sizes)
  t('로고가 있으면 아래를 비움', Math.abs(sizes[1].h - 320) < 6, sizes)
}
