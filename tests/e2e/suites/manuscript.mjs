/** 원고 쓰기: 붙여 넣기, 서식, 블록 넣기와 옮기기, 찾아 바꾸기, 되돌리기 */
import { openManuscript } from './writing.mjs'

export default async h => {
  const { page, t, button, wait, left } = h
  const { block, blocks, paste, paper } = await openManuscript(h)
  await button('구성')
  const menu = async (label, name) => {
    await button(label)
    await page.getByRole('menuitem', { name, exact: true }).click()
  }
  const same = async (label, expected) => {
    const now = await blocks()
    t(label, JSON.stringify(now) === JSON.stringify(expected), now)
  }
  await block(0).click()
  await page.keyboard.type('제목 줄')
  await page.keyboard.press('Enter')
  await paste('text/plain', '가나 다라\n둘째 줄\n\n[이미지1]\n\n소제목 글\n\n마바 가나\n\n[플레이스 지도]\n\n끝')
  await same('글을 붙여 넣으면 문단과 자리로 나뉨', [
    'H1:제목 줄',
    'P:가나 다라\n둘째 줄',
    '[이미지1]',
    'P:소제목 글',
    'P:마바 가나',
    '[플레이스 지도]',
    'P:끝'
  ])
  const letters = await left.locator('.letters dd').allTextContents()
  t('글자 수', letters.join() === '20,16', letters)

  // 서식
  await block(3).click()
  await button('소제목')
  t('소제목', (await blocks())[3] === 'H2:소제목 글')
  /** 구성에 보이는 단락의 이름 */
  const pieces = () => left.locator('.pieces > li > .piece > button:first-child > :last-child')
  t('구성에 소제목이 보임', (await pieces().allTextContents()).join() === '도입,소제목 글')
  await block(4).dblclick()
  await button('굵게')
  t('고른 말만 굵게', (await block(4).locator('strong').count()) === 1)
  await button('글자색')
  await button('글자색 #d64545')
  t(
    '글자색',
    (await block(4)
      .locator('span')
      .first()
      .evaluate(e => getComputedStyle(e).color)) === 'rgb(214, 69, 69)'
  )
  await button('글자색')
  await button('글자색 없음')
  t('글자색 없애기', !(await block(4).locator('[style*=color]').count()))
  await button('형광펜')
  await button('형광펜 #fff1a8')
  t('형광펜', (await block(4).locator('mark').count()) === 1)
  await button('왼쪽')
  t('정렬', (await block(4).evaluate(e => getComputedStyle(e).textAlign)) === 'left')
  await menu('인용구', '세로선')
  t('인용구', (await block(4).getAttribute('data-look')) === 'line')
  await menu('인용구', '테두리')
  t('인용구 모양 바꾸기', (await block(4).getAttribute('data-look')) === 'frame')
  await menu('인용구', '테두리')
  t('인용구 풀기', (await blocks())[4] === 'P:마바 가나')

  // 넣기
  await block(6).click()
  await button('표')
  await page.keyboard.type('머리')
  t('표의 첫 칸에서 이어 씀', (await block(7).locator('th').first().innerText()).trim() === '머리')
  await menu('표', '아래에 줄 넣기')
  t('줄 넣기', (await block(7).locator('tr').count()) === 4)
  await menu('표', '칸 지우기')
  t('칸 지우기', (await block(7).locator('th').count()) === 2)
  await menu('표', '표 지우기')
  t('표 지우기', !(await paper.locator('table').count()))
  await block(1).click()
  await menu('자리 넣기', '이미지')
  t(
    '이미지 자리는 차례대로 번호가 붙음',
    (await blocks()).filter(b => b.startsWith('[이미지')).join() === '[이미지1],[이미지2]'
  )
  await menu('자리 넣기', '메디컬 삽화')
  t(
    '다른 자리는 이미지 번호에 들지 않음',
    (await blocks()).filter(b => /^\[(이미지|메디컬)/.test(b)).join() === '[이미지1],[이미지2],[메디컬 삽화]',
    await blocks()
  )
  await button('되돌리기')
  await button('되돌리기')
  t('되돌리기', (await blocks()).filter(b => b.startsWith('[이미지')).length === 1)

  // 옮기기
  const before = await blocks()
  const grip = page.getByRole('button', { name: '문단 옮기기' })
  await block(4).scrollIntoViewIfNeeded()
  await block(4).hover()
  t('PC 폭에서 손잡이가 보임', await grip.isVisible())
  // 이미지가 작아 두 문단이 한 화면에 들어오는 폭에서 끈다
  await button('모바일 화면')
  await block(1).scrollIntoViewIfNeeded()
  const target = await block(1).boundingBox()
  const from = await block(4).boundingBox()
  await page.mouse.move(from.x + 40, from.y + 8)
  const { x, y, width, height } = await grip.boundingBox()
  t('손잡이는 정사각형', width === height, [width, height])
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 30 })
  t('모바일 폭에서 종이 밖의 손잡이까지 가도 남음', await grip.isVisible())
  await page.mouse.down()
  await page.mouse.move(target.x + 100, target.y + 20, { steps: 6 })
  await page.mouse.move(target.x + 100, target.y + 2, { steps: 4 })
  await page.mouse.up()
  await wait(100)
  const moved = await blocks()
  t('손잡이를 끌어 문단 옮기기', moved[1] === before[4] && moved[2] === before[1], moved)
  await button('PC 화면')
  await button('되돌리기')
  t('옮긴 것도 한 번에 되돌림', JSON.stringify(await blocks()) === JSON.stringify(before))

  await block(6).click()
  await button('소제목')
  const last = await pieces().nth(2).boundingBox()
  const second = await pieces().nth(1).boundingBox()
  await page.mouse.move(last.x + 30, last.y + 10)
  await page.mouse.down()
  await page.mouse.move(second.x + 30, second.y + 20, { steps: 8 })
  await page.mouse.move(second.x + 30, second.y + 4, { steps: 4 })
  await page.mouse.up()
  await wait(300)
  t('구성을 끌면 단락째 옮김', (await blocks())[3] === 'H2:끝', await blocks())
  t(
    '구성의 순서도 같음',
    (await pieces().allTextContents()).join() === '도입,끝,소제목 글,플레이스 지도',
    await pieces().allTextContents()
  )

  // 찾아 바꾸기
  await button('바꾸기')
  await left.getByRole('textbox', { name: '찾을 말' }).fill('가나')
  t('찾은 말을 표시', (await paper.locator('.found').count()) === 2)
  await left.getByRole('textbox', { name: '바꿀 말' }).fill('하하')
  await left.getByRole('button', { name: '모두 바꾸기 (2)' }).click()
  const text = await paper.innerText()
  t('모두 바꾸기', !text.includes('가나') && text.split('하하').length === 3)
  t(
    '바꿔도 꾸밈은 그대로',
    (await paper.locator('strong').innerText()).includes('하하') ||
      (await paper.locator('strong').innerText()) === '마바'
  )
  await button('구성')
  t('다른 화면으로 가면 표시가 사라짐', !(await paper.locator('.found').count()))

  // 다른 곳의 서식
  await paper.press('Control+A')
  await page.keyboard.press('Delete')
  await page.keyboard.press('Enter')
  await paste(
    'text/html',
    '<h3 style="color:red">머리</h3><p style="color:#000;font-family:궁서;text-align:left"><b>굵은</b> 글</p><p>&nbsp;</p><p>[이미지 3]</p>'
  )
  const html = await paper.innerHTML()
  t('붙여 넣은 글은 짜임새와 굵기만 남음', /<h2[^>]*>머리/.test(html) && html.includes('<strong>굵은</strong>'), html)
  t('붙여 넣은 색과 글꼴은 버림', !/궁서|color: ?(red|rgb\(255, 0, 0\)|#000)/.test(html))
  t('자리로 바뀜', (await blocks()).includes('[이미지1]'), await blocks())
}
