/** 구성안과 초안. Gemini의 답은 시험에서 정한다 */
import { DRAFT, fakeGemini, openManuscript, PLANS } from './writing.mjs'

export default async h => {
  const { page, t, button, wait, left } = h
  let answer = {}
  const asked = await fakeGemini(page, body => ({
    json: body?.response_format.schema.properties.plans ? { plans: PLANS } : DRAFT,
    ...answer
  }))
  const { block, blocks } = await openManuscript(h)
  const field = (name, within = page) => within.getByRole('textbox', { name, exact: true })
  const toast = () => page.locator('.toast').innerText()
  await block(1).click()
  await page.keyboard.type('직접 쓴 글')

  // 비어 있는 것
  await button('구성안 만들기')
  t('키워드가 비면 알림', (await toast()) === '키워드가 비어 있음', await toast())
  t(
    '키워드가 먼저, 키워드만 필수',
    (await left.locator('.text-box > span').allInnerTexts()).join() === '키워드필수 입력,주제,원장 의견,수정할 내용',
    await left.locator('.text-box > span').allInnerTexts()
  )
  await field('키워드', left).fill('울쎄라')
  await button('구성안 만들기')
  await wait(200)
  t('인증키가 비면 부탁하지 않음', (await toast()).includes('인증키') && !asked.length, await toast())

  // 설정
  const work = await page.evaluate(() => location.hash)
  const go = hash => page.evaluate(to => (location.hash = to), hash)
  const gemini = page.locator('.setting-row').filter({ hasText: 'Gemini API' })
  const secret = page.locator('.settings').getByLabel('Gemini 인증키', { exact: true })
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await button('계정 메뉴')
  await page.getByRole('menuitem', { name: '설정', exact: true }).click()
  await button('연결 확인', gemini)
  t('인증키가 비면 확인하지 않음', (await toast()).includes('비어 있음') && !asked.length, await toast())
  await secret.fill(' test-key ')
  await button('저장')
  await wait(200)
  await button('연결 확인', gemini)
  await wait(300)
  const models = page.locator('.settings').getByRole('combobox')
  t('일마다 모델을 고름', (await models.count()) === 4, await models.count())
  t('연결 확인', (await toast()) === '연결됨' && asked.pop()?.key === 'test-key', await toast())
  answer = { status: 400, json: [{ error: { details: [{ reason: 'API_KEY_INVALID' }] } }] }
  await button('연결 확인', gemini)
  await wait(300)
  t('맞지 않는 인증키는 확인에서도 알림', (await toast()) === 'Gemini 인증키가 맞지 않음', await toast())
  await go(work)
  await page.locator('.writer[aria-busy=false]').waitFor()
  await wait(400)

  // 잘못된 답
  answer = { status: 400, json: [{ error: { details: [{ reason: 'API_KEY_INVALID' }] } }] }
  await button('구성안 만들기')
  await wait(300)
  t('맞지 않는 인증키', (await toast()) === 'Gemini 인증키가 맞지 않음', await toast())
  answer = { wait: 3000 }
  await button('구성안 만들기')
  const loading = page.locator('.writer .loading')
  await loading.getByRole('heading', { name: '구성안을 만드는 중' }).waitFor()
  await loading.locator('time', { hasText: '0:01' }).waitFor()
  t('기다리는 동안 지난 시간이 올라감', await loading.getByRole('progressbar').isVisible())
  await button('구성', page.locator('.rail'))
  t('다른 메뉴에서는 원고가 보임', (await loading.count()) === 0)
  await button('초안', page.locator('.rail'))
  await button('멈추기')
  t('멈추면 원고로 돌아옴', (await loading.count()) === 0)
  await wait(3200)
  t('멈추면 구성안이 생기지 않음', (await left.locator('.outline li').count()) === 0)

  // 구성안
  answer = {}
  await left.getByRole('switch', { name: '병원 이미지' }).click()
  await button('구성안 만들기')
  await page.locator('.plan').waitFor()
  const { key, store, input, model } = asked.at(-1)
  t('인증키는 헤더로만', key === 'test-key' && !JSON.stringify(asked.at(-1).input).includes('test-key'))
  t('Gemini에 남기지 않음', store === false && model === 'gemini-4-neon', { store, model })
  t(
    '비운 주제와 의견은 키워드로 정하게 함',
    /주제: 정하지 않음/.test(input) && /원장의 의견: 받지 않음/.test(input),
    input
  )
  t('키워드와 이미지 설정을 알림', /주력 키워드: 울쎄라/.test(input) && /병원 이미지: 빼기/.test(input), input)
  t('직접 쓴 원고는 보내지 않음', !JSON.stringify(asked).includes('직접 쓴 글'))
  t('유튜브는 채널이 있는 거래처만', (await left.getByRole('switch', { name: '유튜브 영상' }).count()) === 0)
  t('구성안 세 개', (await left.locator('.outline li').count()) === 3)
  await button('원인으로 나누기', left)
  const plan = page.locator('.plan')
  await field('소제목', plan).nth(1).fill('볼 안쪽')
  await button('단락 더하기', plan)
  await field('소제목', plan).nth(2).fill('이마')
  await plan.locator('.plan-row').nth(1).hover()
  await button('단락 빼기', plan.locator('.plan-row').nth(1))
  t('고친 구성안', (await field('소제목', plan).evaluateAll(all => all.map(a => a.value))).join() === '볼 안쪽,이마')

  // 초안
  await button('이 구성으로 쓰기')
  await page.getByRole('toolbar', { name: '서식' }).waitFor()
  t('고친 구성으로 부탁', /- 볼 안쪽/.test(asked.at(-1).input) && !/- 턱선/.test(asked.at(-1).input))
  const made = await blocks()
  t('제목과 소제목', made[0].includes('울쎄라 통증') && made.includes('H2:턱선'), made)
  t(
    '뺀 이미지는 넣지 않고 하단을 붙임',
    made.filter(b => b.startsWith('[')).join() ===
      '[이미지1],[메디컬 삽화],[홈페이지 바로가기 배너],[플레이스 지도],[의료법 준수 이미지]',
    made
  )
  const paper = page.locator('.writer .tiptap')
  t('강조한 구절', (await paper.locator('strong').allInnerTexts()).includes('턱선'))
  t('도입은 정해진 인사말로', made.includes('P:안녕하세요, 거래처 1입니다. 턱선이 더 아플 수 있습니다.'), made)
  t('목록과 표', (await paper.locator('li').count()) === 2 && (await paper.locator('th, td').count()) === 4)
  const note = field('담을 내용', paper)
  t('이미지에 담을 내용', (await note.first().inputValue()) === '턱선의 단면', await note.first().inputValue())
  await wait(600)
  await note.first().fill('턱선을 옆에서 본 단면')
  await wait(100)
  await button('되돌리기')
  await button('되돌리기')
  t('한 번에 되돌림', (await blocks()).includes('P:직접 쓴 글'), await blocks())
  await button('버전')
  await wait(300)
  t('초안을 써도 버전은 저절로 남지 않음', (await left.locator('.outline li').count()) === 0)

  // 저장
  await page.reload()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t('새로 고쳐도 주제와 구성안이 남음', (await field('키워드', left).inputValue()) === '울쎄라')
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await button('계정 메뉴')
  await page.getByRole('menuitem', { name: '설정', exact: true }).click()
  t('인증키도 남음', (await secret.inputValue()) === 'test-key')

  // 거래처 설정
  await page.evaluate(() => (location.hash = '#/client'))
  await field('진료 과목').fill('피부과')
  await field('원장').fill('김하나')
  await field('병원 강점').fill('원장이 직접 시술')
  await field('주력 시술·수술').fill('울쎄라')
  await field('전체 진료').fill('울쎄라, 보톡스')
  t('쉼표로 나눠 더함', (await page.locator('.tags b').allInnerTexts()).join() === '울쎄라,울쎄라,보톡스')
  await page.getByRole('tab', { name: '블로그' }).click()
  t('꺼 두면 링크 칸이 없음', (await field('유튜브 채널 링크').count()) === 0)
  await page.getByRole('switch', { name: '유튜브 영상' }).click()
  await field('유튜브 채널 링크').fill('https://youtube.com/@test')
  await page.getByRole('switch', { name: '홈페이지 바로가기 배너' }).click()
  t(
    '원고 하단의 차례',
    (await page.locator('section', { hasText: '원고 하단' }).locator('h4').allInnerTexts()).join() ===
      '병원 소개 이미지,홈페이지 바로가기 배너,카카오 상담 배너,문의 전화 배너,추가 이미지,플레이스 지도,의료법 준수 이미지'
  )
  await page.getByRole('switch', { name: '문의 전화 배너' }).click()
  await field('문의 전화번호').fill('02-123-4567')
  t('끄면 주소 칸을 접음', (await field('홈페이지 주소').count()) === 0)
  await field('플레이스 주소').fill('https://naver.me/test')
  await button('저장')
  await wait(200)
  await page.evaluate(() => (location.hash = `#/work/${B.library().works[0].id}/manuscript`))
  await page.locator('.writer[aria-busy=false]').waitFor()
  await left.getByRole('switch', { name: '유튜브 영상' }).waitFor()
  t(
    '강점은 처음에 넣기',
    (await left.getByRole('switch', { name: '병원 강점' }).getAttribute('aria-checked')) === 'true'
  )
  await button('구성안 만들기')
  await page.locator('.plan').waitFor()
  t('거래처의 강점을 알림', /- 강점: 원장이 직접 시술/.test(asked.at(-1).input), asked.at(-1).input)
  await left.getByRole('switch', { name: '병원 강점' }).click()
  await button('닫기')
  await button('구성안 만들기')
  await page.locator('.plan').waitFor()
  t(
    '병원 강점을 빼고 부탁',
    /병원의 강점: 빼기/.test(asked.at(-1).input) && !asked.at(-1).input.includes('원장이 직접 시술'),
    asked.at(-1).input
  )
  t(
    '거래처의 병원 정보를 알림',
    /진료 과목: 피부과\n- 주력 시술과 수술: 울쎄라\n- 전체 진료: 울쎄라, 보톡스/.test(asked.at(-1).input),
    asked.at(-1).input
  )
  const channels = []
  await page.route('**/api/videos?*', route => {
    channels.push(new URL(route.request().url()).searchParams.get('channel'))
    const videos = [
      { id: 'aaaaaaaaaaa', title: '보톡스 이야기', about: '' },
      { id: 'bbbbbbbbbbb', title: '울쎄라 통증 줄이기', about: '마취와 냉각' }
    ]
    return route.fulfill({ json: videos })
  })
  await button('이 구성으로 쓰기')
  await page.getByRole('toolbar', { name: '서식' }).waitFor()
  t('거래처의 채널에서 영상 목록을 읽음', channels.join() === '/@test', channels)
  t('영상의 제목을 알리고 고르게 함', asked.at(-1).input.includes('- bbbbbbbbbbb: 울쎄라 통증 줄이기 (마취와 냉각)'))
  const address = field('영상 주소', paper)
  t('고른 영상이 들어감', (await address.inputValue()) === 'https://youtu.be/bbbbbbbbbbb', await address.inputValue())
  t('원고에서 영상이 바로 보임', (await paper.locator('iframe').getAttribute('src')).includes('/embed/bbbbbbbbbbb'))
  await address.fill('https://youtu.be/abcdefghijk?t=3')
  await paper.locator('iframe').waitFor()
  t(
    '영상 주소면 원고에서 봄',
    (await paper.locator('iframe').getAttribute('src')).includes('/embed/abcdefghijk'),
    await paper.locator('iframe').getAttribute('src')
  )
  const full = await blocks()
  const video = full.indexOf('[유튜브 영상]')
  t(
    '영상은 권하는 글 바로 뒤, 본문 중간에',
    full[video - 1].includes('영상으로') && full[video + 1].startsWith('H2:'),
    full
  )
  t(
    '하단은 거래처에서 고른 것만',
    full.slice(-3).join() === '[문의 전화 배너],[플레이스 지도],[의료법 준수 이미지]' &&
      !full.includes('[홈페이지 바로가기 배너]'),
    full
  )
  const notes = await field('담을 내용', paper).evaluateAll(all => all.map(a => a.value))
  t('자리에 주소와 전화번호', notes.includes('https://naver.me/test') && notes.includes('02-123-4567'), notes)
  t(
    '인사말에 병원과 원장 이름',
    full.some(b => b.startsWith('P:안녕하세요, 거래처 1 김하나 원장입니다.')),
    full
  )
}
