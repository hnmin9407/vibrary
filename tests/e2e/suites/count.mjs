/** 레이아웃의 항목 개수를 늘리고 줄인다 */
import { RATIOS } from '../../../src/editor/config.ts'
export default async ({ page, t, wait, reset }) => {
  const button = name => page.getByRole('button', { name, exact: true })
  const field = page.getByRole('textbox', { name: '항목', exact: true })
  const titles = () =>
    page.evaluate(() =>
      S.slide()
        .els.filter(e => e.slot === 'item.title')
        .map(e => e.html)
    )
  await reset('')
  await page.evaluate(() => {
    A.applyLayout('causes')
    S.select([])
  })
  await wait(100)
  const first = await titles()
  await button('항목 줄이기').click()
  t('줄이면 마지막 항목이 빠짐', (await titles()).join() === first.slice(0, -1).join(), await titles())
  t('잠긴 채로 바뀜', await page.evaluate(() => S.slide().els.every(e => e.locked)))
  await button('항목 늘리기').click()
  t('다시 늘리면 있던 항목이 돌아옴', (await titles()).join() === first.join(), await titles())
  t('가장 많을 때는 더 늘리지 않음', await button('항목 늘리기').isDisabled())
  await page.keyboard.press('Control+z')
  t('되돌리기 한 번에 한 개', (await titles()).length === first.length - 1)
  await field.fill('1')
  await field.press('Enter')
  t('직접 쓴 개수는 두 개부터', (await titles()).length === 2 && (await button('항목 줄이기').isDisabled()))
  await button('레이아웃 기본값으로').click()
  t('기본 개수로', (await titles()).length === first.length)

  await page.evaluate(() => S.select([L.layoutList(S.slide()).list.items[0]], true))
  await button('항목 지우기').click()
  t('잠긴 채로 고른 항목 지우기', (await titles()).length === first.length - 1, await titles())
  await button('항목 추가').click()
  t('잠긴 채로 항목 추가', (await titles()).length === first.length)

  // 줄인 항목은 글, 사진, 꾸밈까지 보관한다
  await reset('')
  const last = () =>
    page.evaluate(() => {
      const s = S.slide()
      const id = L.layoutList(s).list.items.at(-1)
      const { html, color } = s.els.find(e => e.gid === id && e.slot === 'item.title')
      const { icon } = s.els.find(e => e.gid === id && e.slot === 'item.icon')
      return [html, color, icon].join()
    })
  await page.evaluate(() => {
    A.applyLayout('causes')
    S.select([])
  })
  await wait(100)
  await page.evaluate(() => {
    const s = S.slide()
    for (const [i, id] of L.layoutList(s).list.items.entries()) {
      const at = slot => s.els.filter(e => e.gid === id && e.slot === slot)
      A.update(at('item.title'), { html: `쓴 글 ${i}`, color: `#12345${i}` })
      A.update(at('item.icon'), { icon: 'Sun' })
    }
  })
  const wrote = await titles()
  const end = await last()
  await field.fill('2')
  await field.press('Enter')
  await page.evaluate(() => A.replaceAll('쓴 글', '고친 글'))
  await page.evaluate(() => A.applyLayout('checklist'))
  await wait(100)
  await page.evaluate(() => A.applyLayout('causes'))
  await wait(100)
  await button('항목 늘리기').click()
  t('하나 늘리면 바로 다음 항목부터', (await titles()).at(-1) === '고친 글 2', await titles())
  await field.fill(String(wrote.length))
  await field.press('Enter')
  t(
    '글 바꾸기와 레이아웃을 거쳐도 모두 돌아옴',
    (await titles()).join() === wrote.map(v => v.replace('쓴 글', '고친 글')).join(),
    await titles()
  )
  t('꾸밈과 아이콘도 그대로', (await last()) === end.replace('쓴 글', '고친 글'), [end, await last()])
  t('되살린 뒤에는 남은 것이 없음', await page.evaluate(() => !S.slide().asideItems?.length))
  await page.evaluate(() => A.removeItem(L.layoutList(S.slide()).list.items[0]))
  await page.evaluate(() => S.select([]))
  await button('항목 늘리기').click()
  t('지운 항목은 돌아오지 않음', !(await titles()).includes('고친 글 0'), await titles())

  // 자리가 모자라 가려 둔 항목은 줄일 때 나타나지 않는다
  await page.evaluate(() => {
    const env = S.envOf(S.get().doc)
    const items = Array.from({ length: 7 }, (_, i) => ({ title: `글 ${i + 1}` }))
    S.load({ ...S.get().doc, slides: [L.layoutSlide(L.defaultRef('causes'), { title: '제목', items }, env)] })
    S.select([])
  })
  const shown = (await titles()).length
  await button('항목 줄이기').click()
  t('가려 둔 항목이 있어도 하나 줄어듦', (await titles()).length === shown - 1, await titles())
  await button('항목 늘리기').click()
  t('늘리면 방금 줄인 항목부터', (await titles()).at(-1) === `글 ${shown}`, await titles())

  // 모든 레이아웃을 한 개부터 가장 많을 때까지
  const sweep = ({ mood, h }) => {
    const doc = S.get().doc
    const env = S.envOf({ ...doc, h, theme: { ...doc.theme, mood } })
    const out = []
    for (const { id, items, sample } of L.LAYOUTS.filter(l => l.items)) {
      const ref = L.defaultRef(id)
      for (let n = 1; n <= items.max; n++) {
        const content = { ...sample, items: Array.from({ length: n }, (_, i) => sample.items[i] ?? {}) }
        const { els, tight } = L.build(ref, content, env)
        const outside = e => e.x < -1 || e.x + e.w > doc.w + 1 || e.y < -1 || e.y + e.h > h + 1
        if (tight) out.push(`${id} ${n}개 넘침`)
        if (els.some(e => e.type !== 'text' && outside(e))) out.push(`${id} ${n}개 밖으로`)
        if (els.some(e => (e.type !== 'line' && (e.w < 0 || e.h < 0)) || !Number.isFinite(e.x + e.y + e.w + e.h)))
          out.push(`${id} ${n}개 모양`)
      }
    }
    return out
  }
  for (const [mood, name] of [
    ['basic', '기본'],
    ['line', '얇은 선']
  ])
    for (const { h, name: ratio } of RATIOS) {
      const wrong = await page.evaluate(sweep, { mood, h })
      t(`${name} ${ratio}: 항목이 몇 개든 칸을 넘치지 않음`, !wrong.length, wrong)
    }
}
