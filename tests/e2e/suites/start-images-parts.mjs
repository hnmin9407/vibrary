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

/** 메디컬 삽화의 여백과 이름표 */
export async function labels(page, t) {
  const { plain, footed, named, full } = await page.evaluate(async () => {
    const { compose } = await import('/src/imaging/labels.ts')
    const draw = background => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 400 })
      const pen = canvas.getContext('2d')
      pen.fillStyle = background
      pen.fillRect(0, 0, 400, 400)
      pen.fillStyle = '#a33'
      pen.fillRect(100, 150, 200, 100)
      return canvas.toDataURL('image/png')
    }
    const parts = [
      { name: '표피', point: { x: 0.5, y: 0.4 }, span: [0.375, 0.5] },
      { name: '진피', point: { x: 0.5, y: 0.55 }, span: [0.5, 0.625] },
      { name: '왼쪽 부위', point: { x: 0.3, y: 0.45 } },
      { name: '오른쪽 부위', point: { x: 0.7, y: 0.55 } }
    ]
    return {
      plain: await compose(draw('#fff'), [], 0),
      footed: await compose(draw('#fff'), [], 120),
      named: await compose(draw('#fff'), parts, 0),
      full: await compose(draw('#533'), parts, 0)
    }
  })
  t('빈 여백을 자르고 가장자리만 남김', plain.size.w === 1080 && Math.abs(plain.size.h - 580) < 6, plain.size)
  t('로고가 있으면 아래를 비움', footed.size.h - plain.size.h === 80, footed.size)
  /** 그림이 놓인 자리. 여백 없이 가득 찬 그림도 흰 바탕 위에 놓인다 */
  const figureOf = ({ src }) =>
    page.evaluate(async src => {
      const { decode, figureIn } = await import('/src/imaging/ink.ts')
      const image = await decode(src)
      const { figure } = figureIn(image)
      const k = 1080 / image.naturalWidth
      return {
        left: figure.x * k,
        right: (figure.x + figure.w) * k,
        top: figure.y * k,
        bottom: (figure.y + figure.h) * k
      }
    }, src)
  for (const [name, drawn] of [
    ['', named],
    [', 가득 찬 그림', full]
  ]) {
    const { left, right, top, bottom } = await figureOf(drawn)
    const outside = drawn.labels.every(({ x, y, align }) =>
      align === 'right' ? x < left : align === 'left' ? x > right : y < top || y > bottom
    )
    t(`이름은 그림 바깥에${name}`, drawn.labels.length === 4 && outside, [drawn.labels, left, right, top, bottom])
  }
  const lines = name => named.labels.find(l => l.name === name).lines.length
  t('층은 괄호로, 부위는 선 하나로', lines('표피') === 4 && lines('왼쪽 부위') === 1, named.labels)
}
