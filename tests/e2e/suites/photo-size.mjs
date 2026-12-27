/** 사진의 크기를 바꾸면 맞닿은 글 영역이 남은 곳을 채운다 */
export default async ({ page, t, wait, drag, reset }) => {
  const use = async id => {
    await reset('')
    await page.evaluate(id => A.applyLayout(id), id)
    await page.evaluate(() => {
      const { id } = S.slide().els.find(e => e.type === 'image')
      A.flag([id], { locked: false })
      S.select([id], true)
    })
    await wait(100)
  }
  const el = slot => page.evaluate(slot => S.slide().els.find(e => e.slot === slot), slot)
  const near = (a, b) => Math.abs(a - b) <= 2

  // 오른쪽 사진의 왼쪽 가장자리를 끌면 왼쪽 글의 폭이 바뀐다
  await use('cover-portrait')
  const [photo, title] = [await el('photo'), await el('title')]
  await drag(photo.x, 540, photo.x - 80, 540, 'Control')
  const [wide, narrow] = [await el('photo'), await el('title')]
  t('끈 만큼 사진이 커짐', near(wide.w, photo.w + 80) && near(wide.x, photo.x - 80), wide)
  t('그만큼 글 영역이 좁아짐', near(narrow.w, title.w - 80), [title.w, narrow.w])
  await page.evaluate(id => S.startEdit(id), narrow.id)
  await page.keyboard.press('End')
  await page.keyboard.type('가')
  await page.evaluate(() => S.finishEdit())
  t('글을 고쳐도 바꾼 크기는 그대로', near((await el('photo')).w, wide.w), await el('photo'))
  await page.evaluate(id => S.select([id], true), wide.id)
  await page.getByRole('button', { name: '위치와 크기 기본값으로' }).click()
  t('너비를 되돌리면 글 영역도 돌아옴', near((await el('title')).w, title.w) && near((await el('photo')).w, photo.w))

  // 카드 하나의 사진을 바꾸면 모든 카드가 같은 크기가 된다
  await use('process')
  const item = await el('item.photo')
  await drag(item.x + item.w / 2, item.y + item.h, item.x + item.w / 2, item.y + item.h - 100, 'Control')
  const heights = await page.evaluate(() =>
    S.slide()
      .els.filter(e => e.slot === 'item.photo')
      .map(e => e.h)
  )
  t(
    '모든 카드의 사진이 함께 바뀜',
    heights.every(h => near(h, item.h - 100)),
    heights
  )

  // 맞닿은 글이 있는 모든 레이아웃에서 커지고 작아진다
  const sizing = mood => {
    const out = []
    const doc = S.get().doc
    const env = S.envOf({ ...doc, theme: { ...doc.theme, mood } })
    const layouts = L.LAYOUTS.map(l => L.arranged(l.id, env.mood)).filter(l => l.photoEdges)
    for (const { id, photoEdges, sample } of layouts) {
      const s = L.layoutSlide(L.defaultRef(id), sample, env)
      const from = s.els.find(e => e.type === 'image')
      const texts = x => JSON.stringify(x.els.filter(e => e.type === 'text').map(e => [e.x, e.y, e.w, e.fs]))
      const upright = photoEdges !== 'square' && !photoEdges.some(e => 'ew'.includes(e))
      for (const k of [0.6, 3]) {
        const to = { x: from.x, y: from.y, w: from.w, h: from.h }
        if (upright) to.h *= k
        else to.w *= k
        if (photoEdges.includes('w')) to.x = from.x + from.w - to.w
        if (photoEdges.includes('n') && upright) to.y = from.y + from.h - to.h
        const next = L.resizePhoto(s, from.id, photoEdges, from, to, env)
        // 글 아래의 사진은 줄어도 글이 이미 제 크기라 그대로다
        if (k < 1 && !upright && texts(next) === texts(s)) out.push(`${id} 그대로`)
        if (L.build(next.layout, sample, env).tight) out.push(`${id} 넘침`)
      }
    }
    return out
  }
  for (const [mood, name] of [
    ['basic', '기본'],
    ['line', '얇은 선']
  ]) {
    const wrong = await page.evaluate(sizing, mood)
    t(`${name}: 모든 사진 레이아웃에서 글이 따라 바뀌고 넘치지 않음`, !wrong.length, wrong)
  }
}
