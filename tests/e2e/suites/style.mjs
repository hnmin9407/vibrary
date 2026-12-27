/** 꾸밈 하나가 상자 전체와 고른 글자에 정확히 적용되고 패널에 표시되는지 */
import { N, T, styleTools } from './style-helpers.mjs'

/** 이름: [바꾸기, 패널에서 볼 값, 바뀐 값, 화면의 글자가 바뀌었는지] */
export const STYLES = {
  글꼴: [h => h.font(N), 'ff', N, x => x.includes('|' + N + '|')],
  굵기: [h => h.weight('800'), 'fw', '800', x => x.includes('|800|')],
  크기: [h => h.sizeTo('90'), 'fs', '90', x => x.includes('|90|')],
  글자색: [h => h.paint('글자색', '#D64545'), 'color', '#d64545', x => x.includes('rgb(214, 69, 69)')],
  형광펜: [h => h.paint('형광펜', '#CFE8DC'), 'hl', '#cfe8dc', x => x.includes('|hl')],
  밑줄: [h => h.button('밑줄'), 'ul', 'true', x => x.endsWith('ul')],
  굵게: [h => h.button('굵게'), 'b', 'true', x => x.includes('|700|')]
}

export const styleSuite = name => async h => {
  const { page, t, wait, click, reset } = h
  const tools = styleTools(h)
  const { panel, drawn, edit, drag3 } = tools
  const [change, key, want, has] = STYLES[name]
  const act = () => change({ ...h, ...tools })
  await reset(T)
  await click(300, 340)
  await act()
  await wait(60)
  let d = await drawn()
  t('상자만 클릭하면 전체', d.every(has), d)
  t('패널에 표시', (await panel())[key] === want, await panel())
  await page.keyboard.press('Control+z')
  d = await drawn()
  t('한 번에 되돌림', !d.some(has) && d.length === 1, d)
  await reset(T)
  await edit()
  await act()
  await wait(60)
  d = await drawn()
  t('커서만 있으면 전체', d.every(has), d)
  t('커서 상태 패널', (await panel())[key] === want, await panel())
  t(
    '계속 고칠 수 있음',
    await page.evaluate(() => S.get().editing === 'a' && document.activeElement.matches('[data-editing]'))
  )
  await reset(T)
  await drag3()
  await act()
  await wait(60)
  d = await drawn()
  t('끌어 고른 글자만', d.length === 2 && has(d[0]) && d[0].startsWith('가나다|') && !has(d[1]), d)
  t('고른 글자 패널', (await panel())[key] === want, await panel())
  t('선택 유지', (await page.evaluate(() => getSelection().toString())) === '가나다')
  await page.keyboard.press('Control+z')
  await wait(30)
  d = await drawn()
  t('고치는 중 되돌리기', !d.some(has), d)
  await page.keyboard.press('Control+Shift+z')
  await wait(30)
  t('고치는 중 다시 하기', has((await drawn())[0]))
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  await wait(40)
  t('다른 글자를 고르면 패널도 바뀜', (await panel())[key] !== want, await panel())
  await page.keyboard.press('Escape')
  await wait(40)
  d = await drawn()
  t('마친 뒤 유지', d.length === 2 && has(d[0]) && !has(d[1]), d)
  t('섞이면 섞였다고 표시', (await panel())[key] !== want, await panel())
  if (name !== '밑줄' && name !== '굵게') {
    await act()
    await wait(60)
    d = await drawn()
    t('섞인 뒤 전체를 바꾸면 빠짐없이', d.length === 1 && has(d[0]), d)
  }
  // 고르자마자 바로 바꾸기
  await reset(T)
  await edit()
  await page.keyboard.press('Home')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
  await act()
  await wait(60)
  d = await drawn()
  t('고르자마자 바꿔도 고른 글자만', d.length === 2 && has(d[0]) && !has(d[1]), d)
}
