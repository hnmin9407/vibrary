/** AI로 다시 만들기: 원고의 고른 말, 단락, 전체와 슬라이드 한 장, 모든 이미지. AI의 답은 시험에서 정한다 */
import { fakeGemini, openManuscript, SHOTS } from './writing.mjs'

const DOT = 'R0lGODlhAQABAAAAACwAAAAAAQABAAA='
const say = text => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const head = text => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] })
const BODY = [
  say('첫 문단입니다'),
  head('하나'),
  say('하나의 글'),
  { type: 'place', attrs: { name: null, note: '표지' } },
  say('하나의 끝'),
  head('둘'),
  say('둘의 글')
]
const sentIn = ({ input }) => JSON.parse(/\[고칠 곳\]\n(.*)/.exec(input)[1])

export default async h => {
  const { page, t, wait, button, tab, props: right, ready } = h
  await page.evaluate(async content => {
    const { id } = B.library().works[0]
    const title = { type: 'title', content: [{ type: 'text', text: '제목' }] }
    await B.saveWork(id, 'manuscript', { type: 'doc', content: [title, ...content] })
    location.hash = '#/settings'
  }, BODY)
  let answer = () => ({})
  const asked = await fakeGemini(page, body => (body.response_format.type === 'image' ? { image: DOT } : answer(body)))
  await page.locator('.settings').getByLabel('Gemini 인증키', { exact: true }).fill('test-key')
  await button('저장')
  await page.locator('.toast', { hasText: '저장함' }).waitFor()
  await page.evaluate(() => (location.hash = `#/work/${B.library().works[0].id}/manuscript`))
  await page.reload()
  const { block, blocks } = await openManuscript(h)
  const first = await blocks()
  const box = page.getByRole('dialog', { name: 'AI 수정' })
  const change = box.getByLabel('수정할 내용')
  const same = async list => JSON.stringify(await blocks()) === JSON.stringify(list)

  // 고른 말
  await block(1).click()
  await page.keyboard.press('Home')
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight')
  await button('AI 수정', page.locator('.rewrite'))
  t('적기 전에는 수정할 수 없음', await box.getByRole('button', { name: '수정', exact: true }).isDisabled())
  answer = () => ({ json: { text: '**처음** 문' }, wait: 400 })
  await change.fill('더 짧게')
  await button('수정', box)
  await box.getByRole('progressbar').waitFor()
  t('기다리는 동안 고칠 곳이 보임', (await page.locator('.writer .target').innerText()) === '첫 문단')
  await box.waitFor({ state: 'detached' })
  t('고른 말만 바뀜', (await blocks())[1] === 'P:처음 문입니다', await blocks())
  t('강조한 말은 굵게', (await block(1).locator('strong').innerText()) === '처음')
  const { input } = asked.at(-1)
  t(
    '고칠 말과 원고, 의견을 보냄',
    /\[고칠 곳\]\n첫 문단\n/.test(input) && /둘의 글/.test(input) && /더 짧게/.test(input)
  )
  await button('되돌리기')
  t('한 번에 되돌림', await same(first), await blocks())

  // 단락
  await button('구성')
  const section = page.locator('.piece').filter({ hasText: '하나' }).first()
  await section.hover()
  await button('AI 수정', section)
  await box.waitFor()
  // 이미지 자리를 빠뜨린 답
  answer = body => {
    const [title, text] = sentIn(body)
    return { json: { blocks: [title, { ...text, text: '새로 쓴 글' }] } }
  }
  await button('다시 생성', box)
  await box.waitFor({ state: 'detached' })
  const kinds = sentIn(asked.at(-1)).map(({ kind }) => kind)
  t('단락의 블록을 보냄', kinds.join() === 'heading,paragraph,keep,paragraph', kinds)
  const after = await blocks()
  t('단락만 바뀌고 이미지 자리는 남음', after.slice(2, 5).join() === 'H2:하나,P:새로 쓴 글,[이미지1]', after)
  t('다른 단락은 그대로', after.slice(5).join() === 'H2:둘,P:둘의 글', after)
  await button('되돌리기')
  t('단락도 한 번에 되돌림', await same(first), await blocks())

  // 멈추기
  await section.hover()
  await button('AI 수정', section)
  answer = () => ({ json: { blocks: [] }, wait: 800 })
  await button('다시 생성', box)
  await box.getByRole('button', { name: /멈추기/ }).click()
  await wait(1000)
  t('멈추면 그대로', (await same(first)) && (await box.isVisible()))
  await button('닫기', box)
  t('닫으면 표시도 사라짐', (await page.locator('.writer .target').count()) === 0)

  // 원고 전체
  await button('초안')
  const whole = page.locator('.redraw').filter({ hasText: '수정할 내용' })
  t('쓴 구성안이 없으면 다시 생성할 수 없음', await whole.getByRole('button', { name: '다시 생성' }).isDisabled())
  answer = body => ({
    json: { blocks: sentIn(body).map(b => (b.kind === 'heading' ? { ...b, text: `${b.text}!` } : b)) }
  })
  await whole.getByLabel('수정할 내용').fill('소제목에 느낌표')
  await button('수정', whole)
  await wait(600)
  const edited = first.map(b => (b.startsWith('H2') ? `${b}!` : b))
  t('원고 전체에서 적은 것만 바뀜', await same(edited), await blocks())
  await wait(1200)

  // 슬라이드 한 장
  await tab('작업', '이미지')
  await ready()
  const slides = () => page.evaluate(() => S.get().doc.slides)
  const old = await slides()
  await page.evaluate(() => S.set({ sel: [], cur: S.get().doc.slides[0].id }))
  answer = () => ({
    json: { shots: [{ kind: 'slide', layout: old[0].layout.id, title: '새 제목', prompt: '창가의 화분' }] }
  })
  asked.length = 0
  await right.getByLabel('수정할 내용').fill('제목만 바꿔 주세요')
  await button('수정', right)
  await page.waitForFunction(() => JSON.stringify(S.get().doc.slides[0]).includes('새 제목'))
  const now = await slides()
  t('지금 슬라이드만 바뀜', now[0].id === old[0].id && JSON.stringify(now.slice(1)) === JSON.stringify(old.slice(1)))
  t(
    '그림도 넣음',
    now[0].els.some(e => e.type === 'image' && e.src && e.ask?.prompt === '창가의 화분'),
    asked.length
  )
  t('지금 내용과 의견을 보냄', /제목만 바꿔 주세요/.test(asked[0].input) && /\[지금 이미지\]/.test(asked[0].input))
  await page.keyboard.press('Control+z')
  await wait(100)
  t('슬라이드도 한 번에 되돌림', JSON.stringify(await slides()) === JSON.stringify(old))

  // 모든 이미지
  answer = () => ({ json: { shots: SHOTS } })
  await button('모든 이미지 다시 만들기', right)
  await button('돌아가기')
  t('돌아가면 그대로', JSON.stringify(await slides()) === JSON.stringify(old))
  await button('모든 이미지 다시 만들기', right)
  await button('AI로 만들기')
  await page.locator('.shot').first().waitFor()
  t('바꾸기 전에는 저장된 것이 그대로', JSON.stringify(await slides()) === JSON.stringify(old))
  await button('편집하기')
  await page.waitForFunction(() => JSON.stringify(S.get().doc.slides[0]).includes('통증'))
  t('새 이미지로 바뀜', (await slides()).length === 1, (await slides()).length)
  await page.keyboard.press('Control+z')
  await wait(100)
  t('모두 바꾼 것도 한 번에 되돌림', JSON.stringify(await slides()) === JSON.stringify(old))
}
