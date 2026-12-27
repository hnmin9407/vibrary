/** 레이아웃의 소제목, 설명, 맺음말을 켜고 끈다 */
export default async ({ page, t, wait, reset }) => {
  const toggle = name => page.getByRole('switch', { name, exact: true })
  const find = slot => page.evaluate(slot => S.slide().els.find(e => e.slot === slot), slot)
  const press = async name => {
    await toggle(name).click()
    await wait(150)
  }
  const bottom = () =>
    page.evaluate(() => Math.max(...Object.values(S.slide().groups).flatMap(g => (g.cell ? g.cell.y + g.cell.h : []))))

  await reset('')
  await page.evaluate(() => {
    A.applyLayout('causes')
    S.select([])
  })
  await wait(150)
  t('있는 글은 켜져 있음', (await toggle('맺음말').getAttribute('aria-checked')) === 'true')
  t('없는 글은 꺼져 있음', (await toggle('설명').getAttribute('aria-checked')) === 'false')
  await page.evaluate(() => {
    const foot = S.slide().els.find(e => e.slot === 'foot')
    A.update([foot], { html: '직접 쓴 맺음말', color: '#123456' })
  })
  const [before, low] = [await find('foot'), await bottom()]
  await press('맺음말')
  t('끄면 글이 사라짐', !(await find('foot')))
  t('비운 자리를 항목이 채움', (await bottom()) > low, [low, await bottom()])
  await page.evaluate(() => A.applyLayout('checklist'))
  await wait(150)
  t('레이아웃을 바꿔도 꺼진 채로', !(await find('foot')))
  await page.evaluate(() => {
    A.update([S.slide().els.find(e => e.slot === 'title')], { html: '맺음말 제목' })
    A.replaceAll('맺음말', '끝말')
  })
  await page.evaluate(() => A.applyLayout('causes'))
  await wait(150)
  await press('맺음말')
  const after = await find('foot')
  t('켜면 쓴 글과 꾸밈이 돌아옴', after?.html === '직접 쓴 끝말' && after.color === before.color, after)
  t('자리도 그대로', ['x', 'y', 'w', 'h'].every(k => Math.abs(after[k] - before[k]) < 1) && after.locked, after)
  await page.keyboard.press('Control+z')
  t('되돌리기 한 단계', !(await find('foot')))
  await press('설명')
  t('처음 켜면 새 글이 들어감', (await find('sub'))?.html === '설명을 입력해 주세요', await find('sub'))

  // 모든 레이아웃의 모든 글
  const sweep = mood => {
    const doc = S.get().doc
    const env = S.envOf({ ...doc, theme: { ...doc.theme, mood } })
    const names = ['lead', 'title', 'sub', 'foot', 'tag', 'by', 'headA', 'headB', 'headC']
    const out = []
    for (const { id, fields, sample } of L.LAYOUTS)
      for (const field of fields.filter(f => names.includes(f)))
        for (const html of ['', L.PROMPTS[field]]) {
          const { els, tight } = L.build(L.defaultRef(id), { ...sample, [field]: html }, env)
          if (els.some(e => e.slot === field && e.type === 'text') !== !!html)
            out.push(`${id} ${field} ${html || '끔'}`)
          if (tight) out.push(`${id} ${field} ${html || '끔'} 넘침`)
        }
    return out
  }
  for (const [mood, name] of [
    ['basic', '기본'],
    ['line', '얇은 선']
  ]) {
    const wrong = await page.evaluate(sweep, mood)
    t(`${name}: 모든 레이아웃에서 켜고 끌 수 있음`, !wrong.length, wrong)
  }
}
