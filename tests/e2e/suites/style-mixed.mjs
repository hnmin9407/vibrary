/** 여러 꾸밈과 여러 상자를 이어서 바꾸기 */
import { T, P, N, styleTools } from './style-helpers.mjs'

export default async h => {
  const { page, t, el, wait, click, reset, button, paint } = h
  const { panel, drawn, font, weight, sizeTo, edit, drag3 } = styleTools(h)
  await reset(T)
  await drag3()
  await font(N)
  await sizeTo('90')
  await weight('700')
  await paint('글자색', '#D64545')
  await paint('형광펜', '#FFF1A8')
  await button('밑줄')
  await wait(60)
  {
    const d = await drawn()
    t(
      '이어서 6가지 적용',
      d[0] === '가나다|' + N + '|700|90|rgb(214, 69, 69)|hl|ul' &&
        d[1] === '라 마바사|' + P + '|500|60|rgb(29, 36, 41)||',
      d
    )
  }
  for (let i = 0; i < 6; i++) await page.keyboard.press('Control+z')
  t('6번 되돌리면 처음', (await drawn()).length === 1, await drawn())
  await reset(T)
  await click(300, 340)
  for (const f of ['Maplestory', 'Eulyoo1945', 'SB Aggro', 'Paperlogy', N, P]) {
    await font(f)
    await wait(40)
    const d = await drawn()
    t('글꼴 ' + f, d.every(x => x.includes('|' + f + '|')) && (await panel()).ff === f, d)
  }
  await reset(
    "s.els.push(C.text('첫째 글', 200, 300, { id: 'a', fs: 60 }), C.text('<span style=\"font-family: Maplestory\">둘째</span> 글', 200, 500, { id: 'b', fs: 40 }))"
  )
  await page.evaluate(() => S.select(['a', 'b']))
  t('여러 상자의 크기가 다르면 빈칸', (await panel()).fs === '')
  await font(N)
  await wait(40)
  t(
    '여러 상자의 글꼴을 한꺼번에',
    await page.evaluate(() => S.slide().els.every(e => e.ff === 'Noto Serif KR' && !/font-family/.test(e.html)))
  )
  await reset(T)
  await drag3()
  await page.getByLabel('크기', { exact: true }).click()
  await wait(60)
  t('크기 칸을 눌러도 고른 글자 표시 유지', await page.evaluate(() => CSS.highlights.has('picked')))
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await wait(60)
  {
    const d = await drawn()
    t('크기 칸 방향키도 고른 글자만', d.length === 2 && d[0].includes('|62|') && d[1].includes('|60|'), d)
  }
  await reset(T)
  await edit()
  await page.keyboard.press('End')
  await page.keyboard.type('XY')
  await font(N)
  await wait(50)
  await page.keyboard.type('Z')
  await page.keyboard.press('Escape')
  t('치던 자리에서 이어 쓰기', (await el('a')).html.endsWith('마바사XYZ'), await el('a'))
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+z')
  t(
    '글꼴과 글을 따로 되돌림',
    (await el('a')).ff === 'var(--f-body)' && (await el('a')).html.endsWith('XY'),
    await el('a')
  )
}
