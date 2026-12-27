/** 이미지를 시작하지 않은 작업의 이미지 탭: 직접 만들기와 AI로 만들기 */
import { fakeGemini, openManuscript, SHOTS } from './writing.mjs'

const DOT = 'R0lGODlhAQABAAAAACwAAAAAAQABAAA='

export default async h => {
  const { page, t, tab, button, ready } = h
  const empty = page.locator('.start-images')
  const editor = page.locator('.editor')
  const newWork = async () => {
    await page.evaluate(() => B.addWork(B.library().clients[0].id))
    await page.waitForFunction(() => location.hash.endsWith(`${B.library().works.at(-1).id}/manuscript`))
    await page.locator('.writer[aria-busy=false]').waitFor()
  }
  await newWork()
  await tab('작업', '이미지')
  await empty.waitFor()
  t('원고가 없으면 빈 화면', (await editor.count()) === 0)
  t(
    '닫기 단추가 보임',
    await empty
      .locator('.topbar svg')
      .evaluate(svg => getComputedStyle(svg).stroke !== 'none' && svg.clientWidth === 18)
  )
  await button('원고 만들기')
  const { block } = await openManuscript(h)
  t('원고 탭으로 옮김', (await empty.count()) === 0)

  await block(1).click()
  await page.keyboard.type('첫 문단')
  await tab('작업', '이미지')
  await empty.getByRole('button', { name: 'AI로 만들기' }).waitFor()
  t('원고가 있으면 AI로 만들지 고름', (await empty.getByRole('button', { name: '원고 만들기' }).count()) === 0)
  await aiImages(h)

  await newWork()
  await tab('작업', '이미지')
  await button('직접 만들기')
  await ready()
  t('원고 없이 이미지 편집', (await empty.count()) === 0)
  await page.reload()
  await ready()
  t('새로 고쳐도 이미지 편집', (await empty.count()) === 0)

  // 이 화면이 생기기 전에 만든 작업
  await newWork()
  await page.evaluate(() => delete B.library().works.at(-1).unstarted)
  await tab('작업', '이미지')
  await ready()
  t('전에 만든 작업은 슬라이드가 보임', (await empty.count()) === 0)
}

/** 문단 하나를 쓴 작업에서 시작한다 */
async function aiImages({ page, t, tab, button, ready, wait }) {
  const place = (name, note) => ({ type: 'place', attrs: { name, note } })
  await page.evaluate(
    async extra => {
      const { id, manuscript } = B.library().works.at(-1)
      const title = { type: 'title', content: [{ type: 'text', text: '<b>울쎄라</b> 통증' }] }
      const content = [title, ...manuscript.content.slice(1), ...extra]
      await B.saveWork(id, 'manuscript', { ...manuscript, content })
    },
    [
      place(null, '표지'),
      place('메디컬 삽화', '피부 단면'),
      place(null, '턱선'),
      place('병원 이미지', '상담'),
      place(null, '정리'),
      place('플레이스 지도', null),
      { type: 'place', attrs: { name: '병원 이미지', photo: 'p1' } }
    ]
  )
  await page.evaluate(async src => {
    const { id } = B.library().clients[0]
    await B.saveClient(id, { photos: [{ id: 'p1', src, w: 1, h: 1 }] })
  }, `data:image/gif;base64,${DOT}`)
  let answer = {}
  const asked = await fakeGemini(page, ({ response_format: { type } }) =>
    type === 'image' ? { image: DOT, ...answer } : { json: { shots: SHOTS } }
  )
  await page.evaluate(() => (location.hash = '#/settings'))
  await page.locator('.settings').getByLabel('인증키', { exact: true }).fill('test-key')
  await button('저장')
  await page.evaluate(() => (location.hash = `#/work/${B.library().works.at(-1).id}`))
  await button('AI로 만들기')

  // 구성
  const shots = page.locator('.shot')
  await shots.first().waitFor()
  const { input } = asked.at(-1)
  t('썸네일에 쓸 제목을 알림', input.includes('그대로 쓴다: <b>울쎄라</b> 통증'), input)
  t('원고를 보냄', /첫 문단/.test(input) && /\[메디컬 삽화: 피부 단면\]/.test(input) && !/지도/.test(input), input)
  t('장수를 알림', /slide: 3장\n- illustration: 1장\n- doctor: 1장/.test(input), input)
  const names = await shots.evaluateAll(all => all.map(e => e.ariaLabel))
  t('스튜디오 이미지가 먼저', names.join() === '이미지 1,이미지 2,이미지 3,메디컬 삽화,병원 이미지,병원 이미지', names)
  t('그림이 없는 레이아웃은 프롬프트도 없음', (await shots.nth(2).getByRole('textbox').count()) === 0)
  t(
    '올려 둔 병원 이미지는 그리지 않고 그대로',
    (await shots.nth(5).getByRole('switch').count()) === 0 && (await shots.nth(5).locator('img').count()) === 1
  )
  t(
    '확인하기 전에는 그리지 않음',
    asked.every(a => a.response_format.type === 'text')
  )

  // 추가 의견
  t('원고로 만든 프롬프트가 보임', (await shots.nth(0).locator('p').innerText()) === '밝은 진료실')
  await page.getByLabel('전체 추가 의견').fill('차분하게')
  await shots.nth(0).getByLabel('추가 의견', { exact: true }).fill('창가의 화분')
  await shots.nth(1).getByRole('switch', { name: '그림 생성' }).click()
  await tab('작업', '원고')
  await tab('작업', '이미지')
  t(
    '원고 탭에 다녀와도 남음',
    (await shots.nth(0).getByLabel('추가 의견', { exact: true }).inputValue()) === '창가의 화분'
  )

  // 생성
  answer = { status: 500, json: {} }
  await button('3장 생성')
  await page.locator('.toast').getByText('3장 실패').waitFor()
  t('실패하면 다시 생성할 수 있음', await page.getByRole('button', { name: '3장 생성' }).isVisible())
  answer = { wait: 1000 }
  asked.length = 0
  await button('3장 생성')
  const bar = page.getByRole('progressbar', { name: '이미지 생성' })
  const state = page.locator('.drawing-state')
  await state.getByText('3장 중 0장').waitFor()
  await state.getByText('3장 중 2장').waitFor()
  t('만든 장수만큼 바가 참', (await bar.getAttribute('aria-valuenow')) === '2')
  t('지난 시간', /0:0[1-2]/.test(await state.locator('time').innerText()))
  await button('멈추기')
  await wait(1300)
  t('멈추면 그림이 들어가지 않음', (await page.getByRole('button', { name: '1장 생성' }).count()) === 1)
  answer = {}
  await button('1장 생성')
  await page.getByRole('button', { name: '다시 생성' }).nth(2).waitFor()
  const cover = asked.find(a => a.input.includes('창가의 화분'))
  t('원고의 프롬프트에 의견을 덧붙임', /밝은 진료실[\s\S]*차분하게\n창가의 화분$/.test(cover?.input), asked)
  t(
    '그 이미지의 의견은 다른 이미지에 보내지 않음',
    asked.filter(a => a.input.includes('창가의 화분')).length === 1 && asked.every(a => a.input.includes('차분하게'))
  )
  t('자리에 맞는 비율', cover?.response_format.aspect_ratio !== undefined && cover.store === false, cover)
  t('끈 것은 그리지 않고, 멈춘 것만 다시 그림', asked.length === 4, asked.length)
  await button('다시 생성', shots.nth(0))
  await wait(400)
  t('한 장만 다시 생성', asked.length === 5)

  // 편집
  await button('편집하기')
  await ready()
  const slides = await page.evaluate(() =>
    S.get().doc.slides.map(({ layout, els }) => ({
      layout: layout.id,
      pictures: els.filter(e => e.type === 'image' && !e.logo).map(e => !!e.src),
      text: els.filter(e => e.type === 'text').map(e => e.html)
    }))
  )
  t(
    '슬라이드로 바뀜',
    slides.map(s => s.layout).join() === 'cover-photo,definition,summary,blank,blank,blank',
    slides.map(s => s.layout)
  )
  t('그림이 들어감', slides.map(s => s.pictures.join()).join('|') === 'true|false||true|true|true', slides)
  t('썸네일 제목은 원고의 제목', slides[0].text.includes('&lt;b&gt;울쎄라&lt;/b&gt; 통증'), slides[0].text)
  t('메디컬 삽화는 글 없이 그림 하나로', slides[3].text.length === 0 && slides[3].pictures.length === 1, slides[3])
  t('안내 글이 남지 않음', !slides.some(s => s.text.some(text => /입력해 주세요/.test(text))), slides)
  await page.reload()
  await ready()
  t('새로 고쳐도 남음', await page.evaluate(() => S.get().doc.slides[0].els.some(e => e.type === 'image' && e.src)))

  // 편집 화면에서 다시 만들기
  const pick = at =>
    page.evaluate(i => {
      const s = S.get().doc.slides[i]
      S.goTo(s.id)
      S.select([s.els.find(e => e.type === 'image' && !e.logo).id])
    }, at)
  await pick(0)
  const right = page.locator('.redraw')
  await button('AI 생성')
  t('앞서 쓴 프롬프트와 의견이 남아 있음', (await right.locator('p').innerText()) === '밝은 진료실')
  const note = right.getByLabel('추가 의견', { exact: true })
  t('전체 의견과 그 이미지의 의견', (await note.inputValue()) === '차분하게\n창가의 화분', await note.inputValue())
  await note.fill('노란 꽃')
  answer = { wait: 800 }
  asked.length = 0
  const before = await page.evaluate(() => S.get().doc.slides[0].els.find(e => e.type === 'image').src)
  await page.evaluate(() => A.update([S.slide().els.find(e => e.type === 'image')], { src: null }))
  await button('생성')
  await right.getByRole('progressbar').waitFor()
  await pick(1)
  t('다른 칸은 따로', (await page.locator('.redraw').count()) === 0)
  await page.waitForFunction(() => S.get().doc.slides[0].els.find(e => e.type === 'image').src)
  t('옮겨 갔어도 그 칸에 들어감', !!before && /밝은 진료실[\s\S]*노란 꽃$/.test(asked[0].input), asked)
  await wait(1000)
  await page.reload()
  await ready()
  await pick(0)
  await button('AI 생성')
  t('의견을 기억함', (await note.inputValue()) === '노란 꽃', await note.inputValue())
  // 프롬프트가 없는 칸
  await page.evaluate(() => A.applyLayout('definition'))
  await page.evaluate(() => A.update([S.slide().els.find(e => e.type === 'image')], { ask: undefined }))
  await pick(0)
  asked.length = 0
  if (!(await right.count())) await button('AI 생성')
  await button('생성')
  await page.waitForTimeout(1200)
  t('프롬프트가 없으면 슬라이드의 글로', /글의 제목: [\s\S]*울쎄라/.test(asked[0]?.input), asked)
}
