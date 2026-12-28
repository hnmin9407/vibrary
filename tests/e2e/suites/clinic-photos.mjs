/** 거래처에 올려 둔 병원 이미지가 원고와 .docx에 들어간다 */
import { readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { DRAFT, fakeGemini, openManuscript, PLANS } from './writing.mjs'

export default async h => {
  const { page, t, wait, button } = h
  await fakeGemini(page, body => ({
    json: body.response_format.schema.properties.plans ? { plans: PLANS } : DRAFT
  }))
  const go = hash => page.evaluate(to => (location.hash = to), hash)
  /** 색이 다른 작은 사진 */
  const picture = async (name, color) => ({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(
      await page.evaluate(fill => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 })
        const pen = canvas.getContext('2d')
        pen.fillStyle = fill
        pen.fillRect(0, 0, 60, 40)
        return canvas.toDataURL('image/png').split(',')[1]
      }, color),
      'base64'
    )
  })

  // 올리기
  await openManuscript(h)
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await go('#/settings')
  await page.locator('.settings').getByLabel('Gemini 인증키', { exact: true }).fill('test-key')
  await button('저장')
  await go('#/client')
  await page.getByRole('tab', { name: '블로그' }).click()
  const list = page.getByRole('group', { name: '병원 이미지 목록' })
  const files = [await picture('a.png', 'red'), await picture('b.png', 'green'), await picture('c.png', 'blue')]
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    list.getByRole('button', { name: '이미지 추가' }).click()
  ])
  await chooser.setFiles(files)
  await list.locator('img').nth(2).waitFor()
  await list.locator('img').nth(2).hover()
  const remove = list.getByRole('button', { name: '이미지 삭제' }).nth(2)
  await remove.click()
  await wait(600)
  await remove.click()
  t('여러 장을 올리고 지움', (await list.locator('img').count()) === 2)
  const photos = () => page.evaluate(() => B.library().clients[0].photos?.map(p => p.id) ?? [])
  t('저장하기 전에는 그대로', (await photos()).length === 0)
  await button('저장')
  await wait(300)
  await page.reload()
  await page.getByRole('tab', { name: '블로그' }).click()
  await list.locator('img').nth(1).waitFor()
  t(
    '새로 고쳐도 사진이 보임',
    await list.locator('img').evaluateAll(all => all.every(i => i.src.startsWith('data:') && i.naturalWidth === 60))
  )
  const [first, second] = await photos()
  const legal = page.getByRole('group', { name: '의료법 준수 이미지 목록' })
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    legal.getByRole('button', { name: '이미지 추가' }).click()
  ])
  await picker.setFiles([await picture('d.png', 'black')])
  await legal.locator('img').waitFor()
  await button('저장')
  await wait(300)
  await page.getByRole('switch', { name: '병원 이미지' }).click()
  t('끄면 목록을 접음', (await list.count()) === 0)
  await page.getByRole('switch', { name: '병원 이미지' }).click()

  // 초안
  const draft = async () => {
    await page.locator('.writer[aria-busy=false]').waitFor()
    await page.getByLabel('키워드', { exact: true }).fill('울쎄라')
    await button('구성안 만들기')
    await page.locator('.plan').waitFor()
    await button('이 구성으로 쓰기')
    await page.getByRole('toolbar', { name: '서식' }).waitFor()
    await wait(1000)
  }
  const placed = () =>
    page.evaluate(() =>
      B.library().works.map(w => w.manuscript?.content.find(n => n.attrs?.name === '병원 이미지')?.attrs.photo)
    )
  await go(`#/work/${await page.evaluate(() => B.library().works[0].id)}/manuscript`)
  await draft()
  t('초안의 병원 이미지 자리에 들어감', (await placed())[0] === first, await placed())
  const spot = page.locator('.writer .spot[aria-label="병원 이미지"]')
  t('원고에서 사진이 보임', (await spot.locator('img.cover').count()) === 1)
  t('사진이 있으면 이름을 적지 않음', (await spot.locator('.photo-spot > span').count()) === 0)
  t('사진은 700px 폭으로', (await spot.locator('img.cover').evaluate(e => e.clientWidth)) === 700)
  const last = page.locator('.writer .spot').last()
  t('맨 아래에 의료법 준수 이미지', (await last.locator('img.cover').count()) === 1)

  const waiting = page.waitForEvent('download', { timeout: 15000 })
  await button('.docx 저장')
  const inside = Object.keys(unzipSync(readFileSync(await (await waiting).path())))
  t('.docx에 사진이 들어감', inside.filter(name => /^word\/media\/.+\.jpg$/.test(name)).length === 2, inside)

  // 바꾸기
  const change = spot.getByRole('button', { name: '이미지 변경' })
  await spot.scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)
  await wait(300)
  const seen = () => spot.locator('.spot-tools').evaluate(e => getComputedStyle(e).opacity)
  const hidden = await seen()
  await spot.hover()
  await wait(300)
  t('사진에 올려야 바꾸는 단추가 보임', hidden === '0' && (await seen()) === '1', [hidden, await seen()])
  await change.click()
  const popup = page.getByRole('dialog', { name: '이미지 변경' })
  t('팝업에 올려 둔 이미지', (await popup.locator('.photo-choices button').count()) === 2)
  t('지금 이미지를 표시', (await popup.locator('[aria-pressed=true]').getAttribute('aria-label')) === '병원 이미지 1')
  await popup.getByRole('button', { name: '병원 이미지 2' }).click()
  t('고르면 팝업이 닫힘', (await popup.count()) === 0)
  await wait(1000)
  t('원고에서 다른 사진으로 바꿈', (await placed())[0] === second, await placed())
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })

  await page.evaluate(() => B.addWork(B.library().clients[0].id))
  await draft()
  t('다른 글에는 덜 쓴 사진부터', (await placed())[1] === first, await placed())

  // 색마다의 이미지와 하단의 순서
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await page.evaluate(async () => {
    const { id, theme } = B.library().clients[0]
    await B.saveClient(id, { theme: { ...theme, main: '#2b6496', mains: ['#2b6496', '#c2552d'] } })
  })
  await go('#/client')
  await page.reload()
  await page.getByRole('tab', { name: '블로그' }).click()
  t('병원 이미지에는 색을 나누지 않음', (await list.getByRole('button', { name: '색 2 이미지' }).count()) === 0)
  const [colored] = await Promise.all([
    page.waitForEvent('filechooser'),
    legal.getByRole('button', { name: '색 2 이미지' }).click()
  ])
  await colored.setFiles([await picture('e.png', 'orange')])
  await legal.locator('img').nth(1).waitFor()
  const grips = page.locator('[data-grip]')
  const ids = () => grips.evaluateAll(all => all.map(e => e.ariaLabel.replace(' 순서 바꾸기', '')))
  const before = await ids()
  await grips.last().focus()
  await page.keyboard.press('ArrowUp')
  t('글쇠로 순서를 바꿈', (await ids()).at(-2) === before.at(-1), await ids())
  await grips.nth(0).evaluate(e => e.scrollIntoView({ block: 'start' }))
  const from = await grips.nth(0).boundingBox()
  const to = await grips.nth(1).boundingBox()
  await page.mouse.move(from.x + 10, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(from.x + 10, from.y + 30, { steps: 4 })
  await page.mouse.move(to.x + 10, to.y + 60, { steps: 20 })
  await wait(300)
  await page.mouse.up()
  await wait(300)
  t('끌어서 순서를 바꿈', (await ids())[1] === before[0], await ids())
  const wanted = await ids()
  await button('저장')
  await wait(400)
  await page.reload()
  await page.getByRole('tab', { name: '블로그' }).click()
  await legal.locator('img').nth(1).waitFor()
  t('순서와 색 이미지가 남음', (await ids()).join() === wanted.join(), await ids())
  await page.evaluate(() => B.addWork(B.library().clients[0].id))
  await draft()
  const endings = await page.evaluate(() =>
    B.library()
      .works.at(-1)
      .manuscript.content.filter(n => n.type === 'place')
      .map(n => n.attrs.name)
  )
  t(
    '초안의 하단이 그 순서',
    wanted.filter(name => endings.includes(name)).join() === endings.filter(name => wanted.includes(name)).join(),
    endings
  )
  const legalSpot = page.locator('.writer .spot[aria-label="의료법 준수 이미지"] img.cover')
  const shown = () => legalSpot.getAttribute('src')
  const basic = await shown()
  await button('색 2')
  await wait(400)
  t('원고 화면에서 색을 바꾸면 그 색의 이미지', (await shown()) !== basic)
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await go(`#/work/${await page.evaluate(() => B.library().works[1].id)}/manuscript`)
  await page.locator('.writer[aria-busy=false]').waitFor()

  // 보관함에서 모두 저장
  await button('작업 닫기')
  await page.locator('.window').waitFor({ state: 'detached' })
  await go('#/')
  const count = await page.evaluate(async () => {
    const { theme } = B.library().clients[0]
    const work = B.library().works.at(-1)
    await B.saveWork(work.id, 'doc', {
      ...work.doc,
      theme: { ...work.doc.theme, main: theme.main, mains: theme.mains }
    })
    return work.doc.slides.length
  })
  await page.locator('.work-tile').first().click({ button: 'right' })
  const [zip] = await Promise.all([
    page.waitForEvent('download', { timeout: 40000 }),
    page.getByRole('menuitem', { name: '이미지 저장' }).click()
  ])
  const saved = unzipSync(readFileSync(await zip.path()))
  const paths = Object.keys(saved)
  const common = paths.filter(name => name.endsWith('의료법 준수 이미지.jpg'))
  t(
    '색마다 폴더에 슬라이드와 하단 이미지',
    ['01/', '02/'].every(folder => paths.filter(name => name.startsWith(folder)).length === count + 1) &&
      paths.length === (count + 1) * 2,
    paths
  )
  t(
    '하단 이미지는 색에 맞는 것으로',
    common.length === 2 && Buffer.compare(Buffer.from(saved[common[0]]), Buffer.from(saved[common[1]])) !== 0,
    common
  )
  await go(`#/work/${await page.evaluate(() => B.library().works[1].id)}/manuscript`)
  await page.locator('.writer[aria-busy=false]').waitFor()

  // 원고 하단이 세 가지뿐이던 때의 거래처
  const old = await page.evaluate(async () => {
    const { upgradeClient } = await import('/src/storage/upgradeClient.ts')
    const endings = { link: false, map: true, legal: true }
    return upgradeClient({ legal: [{ id: 'x' }], writing: { endings, linkUrl: 'a', mapUrl: 'b', doctor: '김' } })
  })
  t(
    '전에 정한 원고 하단을 이어받음',
    old.banners.legal[0].id === 'x' &&
      old.writing.doctor === '김' &&
      old.writing.endings.homepage.on === false &&
      old.writing.endings.homepage.link === 'a' &&
      old.writing.endings.map.link === 'b' &&
      !('linkUrl' in old.writing),
    old
  )

  // 이름이 바뀌기 전의 원고
  await page.evaluate(async () => {
    const { id, manuscript } = B.library().works[1]
    const content = [...manuscript.content, { type: 'place', attrs: { name: '원장 컨셉 이미지', note: '상담' } }]
    await B.saveWork(id, 'manuscript', { ...manuscript, content })
  })
  await page.reload()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t('예전 이름의 자리도 새 이름으로', (await spot.count()) === 2 && !(await page.getByText('원장 컨셉 이미지').count()))
  await spot.nth(1).getByRole('button', { name: '이미지 선택' }).click()
  await page.getByRole('dialog', { name: '이미지 선택' }).getByRole('button', { name: '병원 이미지 1' }).click()
  t('사진이 없던 자리에 고른 사진이 들어감', (await spot.nth(1).locator('img.cover').count()) === 1)
}
