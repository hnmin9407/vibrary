/** 무드 바꾸기: 모든 레이아웃이 선 무드로 바뀌고, 직접 고친 것은 남고, 다시 돌아온다 */
import { RATIOS } from '../../../src/editor/config.ts'
export default async ({ page, t, reset, button, left }) => {
  const shapes = () =>
    page.evaluate(() =>
      S.get().doc.slides.map(s => ({
        id: s.layout.id,
        bg: s.bg,
        bgTo: s.bgTo,
        // 새로 만든 요소는 이름이 다르므로 자리와 모양만 견준다
        els: s.els
          .map(e => {
            const kept = Object.entries(e).filter(([key, value]) => !['id', 'gid'].includes(key) && value !== undefined)
            return JSON.stringify([!!e.gid, kept.toSorted()])
          })
          .toSorted()
      }))
    )
  await reset('')
  for (const { name, h } of RATIOS) {
    const tight = await page.evaluate(h => {
      const doc = S.get().doc
      const env = S.envOf({ ...doc, h, theme: { ...doc.theme, mood: 'line' } })
      return L.LAYOUTS.filter(l => L.build(L.defaultRef(l.id), l.sample, env).tight).map(l => l.id)
    }, h)
    t(`${name} 얇은 선: 예시 글이 넘치지 않음`, !tight.length, tight)
  }
  await page.evaluate(() => {
    const { doc } = S.get()
    const env = S.envOf(doc)
    S.load({ ...doc, slides: L.LAYOUTS.map(l => L.layoutSlide(L.defaultRef(l.id), l.sample, env)) })
  })
  const before = await shapes()

  await button('공통')
  await button('얇은 선', left)
  await page.waitForFunction(() => S.get().doc.theme.mood === 'line')
  const thick = await page.evaluate(() =>
    S.get()
      .doc.slides.filter(s => s.els.some(e => e.type === 'line' && e.sw !== 1))
      .map(s => s.layout.id)
  )
  t('나누는 선은 모두 1px', !thick.length, thick)
  const fresh = await page.evaluate(() => {
    const env = S.envOf(S.get().doc)
    return S.get()
      .doc.slides.filter(s => {
        const built = L.build(s.layout, L.contentOf(s), env)
        const order = x => x.els.map(e => L.slotKey(x, e)).join()
        if (order(s) !== order({ ...s, ...built })) return true
        const at = new Map(built.els.map(e => [L.slotKey({ ...s, ...built }, e), e]))
        return (
          built.els.length !== s.els.length ||
          s.els.some(e => {
            const b = at.get(L.slotKey(s, e))
            return !b || ['x', 'y', 'w', 'h'].some(k => Math.abs(b[k] - e[k]) > 0.1)
          })
        )
      })
      .map(s => s.layout.id)
  })
  t('바꾼 슬라이드가 새로 만든 것과 같은 자리와 순서', !fresh.length, fresh)

  const names = () => page.locator('.editor .left .tile').allTextContents()
  await page.getByRole('button', { name: '레이아웃 바꾸기', exact: true }).click()
  const lined = await names()
  t('고르는 화면의 이름이 겹치지 않음', new Set(lined).size === lined.length, lined)
  await button('공통')
  await button('기본', left)
  await page.waitForFunction(() => S.get().doc.theme.mood === 'basic')
  const after = await shapes()
  const wrong = before.filter((s, i) => JSON.stringify(s) !== JSON.stringify(after[i])).map(s => s.id)
  t('기본으로 돌아오면 처음과 같음', !wrong.length, wrong)

  await page.evaluate(() => {
    const title = S.slide().els.find(e => e.slot === 'title')
    A.update([title], { html: '직접 쓴 제목', color: '#123456' })
  })
  await button('얇은 선', left)
  await page.waitForFunction(() => S.get().doc.theme.mood === 'line')
  const title = await page.evaluate(() => S.slide().els.find(e => e.slot === 'title'))
  t('직접 고친 글과 색은 남음', title.html === '직접 쓴 제목' && title.color === '#123456', title)
  await page.keyboard.press('Control+z')
  t('무드 바꾸기는 되돌리기 한 단계', await page.evaluate(() => S.get().doc.theme.mood === 'basic'))

  // 연한 바탕은 어느 무드든 메인색을 따른다
  const paper = async (mood, main) => {
    await page.evaluate(theme => A.setTheme(theme), { mood, main })
    await page.waitForFunction(mood => S.get().doc.theme.mood === mood, mood)
    return page.evaluate(() => getComputedStyle(document.querySelector('[data-slide]')).getPropertyValue('--c-paper'))
  }
  const green = await paper('line', '#1f6f5c')
  const pink = await paper('line', '#b5476a')
  t('얇은 선: 연한 바탕이 메인색을 따름', green !== pink, [green, pink])
  t('기본 무드와 같은 바탕', (await paper('basic', '#b5476a')) === pink, pink)
}
