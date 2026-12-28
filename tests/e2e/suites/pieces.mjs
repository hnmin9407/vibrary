/** 원고의 구성에서 순서 바꾸기, 확대, 끌 때 스크롤, 이미지 편집기로 이어지는 병원 이미지 */
import { openManuscript } from './writing.mjs'

const say = text => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const head = text => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] })
const place = attrs => ({ type: 'place', attrs })
const LONG = '긴 문단입니다. '.repeat(60)
const BODY = [
  say('첫 문단'),
  place({ name: null, note: '표지' }),
  head('하나'),
  say('하나의 글'),
  place({ name: '병원 이미지', photo: 'mine' }),
  say(LONG),
  head('둘'),
  say(LONG),
  place({ name: '유튜브 영상', note: 'https://youtu.be/bbbbbbbbbbb' }),
  place({ name: '플레이스 지도' })
]

export default async h => {
  const { page, t, wait, button, tab } = h
  await page.evaluate(async content => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 })
    const [client] = B.library().clients
    await B.saveClient(client.id, { photos: [{ id: 'mine', src: canvas.toDataURL('image/jpeg'), w: 60, h: 40 }] })
    const title = { type: 'title', content: [{ type: 'text', text: '제목' }] }
    await B.saveWork(B.library().works[0].id, 'manuscript', { type: 'doc', content: [title, ...content] })
  }, BODY)
  await page.reload()
  const { blocks, block } = await openManuscript(h)

  // 구성
  await button('구성')
  const rows = page.locator('.piece')
  await rows.first().waitFor()
  const list = () =>
    rows.evaluateAll(all => all.map(row => [...row.firstElementChild.children].map(e => e.textContent).join(':')))
  const first = await list()
  const kinds = ['단락:도입', '이미지:이미지1', '단락:하나', '이미지:병원 이미지', '동영상:유튜브 영상']
  t(
    '종류마다 칩이 붙음',
    [...kinds, '하단 공통:플레이스 지도'].every(row => first.includes(row)),
    first
  )
  const from = await rows.filter({ hasText: '병원 이미지' }).boundingBox()
  const to = await rows.filter({ hasText: '유튜브 영상' }).boundingBox()
  await page.mouse.move(from.x + 60, from.y + 15)
  await page.mouse.down()
  await page.mouse.move(from.x + 60, from.y + 24, { steps: 3 })
  await page.mouse.move(to.x + 60, to.y + 28, { steps: 15 })
  await wait(250)
  await page.mouse.up()
  await wait(300)
  const moved = await list()
  t('이미지를 다른 단락으로 옮김', moved.indexOf('이미지:병원 이미지') > moved.indexOf('단락:둘'), moved)
  t('원고도 같은 순서', (await blocks()).indexOf('[병원 이미지]') > (await blocks()).indexOf('H2:둘'), await blocks())
  await button('되돌리기')
  await wait(100)
  t('한 번에 되돌림', JSON.stringify(await list()) === JSON.stringify(first), await list())

  // 확대
  const size = () => block(1).evaluate(e => e.getBoundingClientRect().height)
  const before = await size()
  await button('크게 보기')
  await button('크게 보기')
  t('원고를 크게 봄', (await size()) > before * 1.15, [before, await size()])
  await block(1).hover()
  const grip = await page.locator('.writer .grip').boundingBox()
  t('확대해도 손잡이는 문단 옆', Math.abs(grip.y - (await block(1).boundingBox()).y) < 12, grip)

  // 끌 때 스크롤
  const area = page.locator('.writer .desk > .scroll')
  const box = await area.boundingBox()
  await page.mouse.move(grip.x + 8, grip.y + 8, { steps: 4 })
  await page.mouse.down()
  await page.mouse.move(box.x + 300, box.y + 300, { steps: 4 })
  await page.mouse.move(box.x + 300, box.y + box.height - 6, { steps: 4 })
  await wait(400)
  t('끝으로 끌면 저절로 넘김', (await area.evaluate(e => e.scrollTop)) > 60)
  await page.mouse.up()
  await button('되돌리기')
  await button('원래 크기')

  // 영상 주소
  const link = page.locator('.writer .tiptap').getByRole('textbox', { name: '영상 주소' })
  await link.fill('https://youtu.be/ccccccccccc')
  await page.locator('iframe[src*="ccccccccccc"]').waitFor()
  t('영상 주소를 고치면 영상이 바뀜', (await page.locator('iframe[src*="bbbbbbbbbbb"]').count()) === 0)

  // 병원 이미지
  const spot = page.locator('.writer .spot[aria-label="병원 이미지"]')
  const slides = () => page.evaluate(() => S.get().doc.slides.length)
  const count = await page.evaluate(() => B.library().works[0].doc.slides.length)
  const edit = async () => {
    await spot.scrollIntoViewIfNeeded()
    await spot.hover()
    await spot.getByRole('button', { name: '이미지 수정' }).click()
    await page.waitForFunction(() => S.slide()?.clinicPhoto === 'mine')
  }
  await edit()
  t('병원 이미지로 슬라이드를 만들어 엶', (await slides()) === count + 1)
  t('높이는 사진에 맞춤', (await page.evaluate(() => S.slide().h)) === 720)
  await tab('작업', '원고')
  await spot.locator('span.cover').waitFor()
  t('원고에는 고친 이미지가 보임', (await spot.locator('img.cover').count()) === 0)
  await edit()
  t('다시 열면 만들어 둔 슬라이드로', (await slides()) === count + 1)
}
