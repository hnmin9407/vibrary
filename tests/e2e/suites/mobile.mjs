/** 원고를 모바일 폭으로 보고 그에 맞춰 줄을 바꾼다 */
import { openManuscript } from './writing.mjs'

const LONG =
  '울쎄라는 초음파 에너지를 피부 깊은 층에 모아 전달하는 시술이라, 뼈와 가까운 부위에서는 울리는 느낌이 더 크게 느껴질 수 있습니다. 볼처럼 지방이 두꺼운 곳은 상대적으로 편안합니다.'

export default async h => {
  const { page, t, button, wait } = h
  const { block, blocks, paste, paper } = await openManuscript(h)
  await block(1).click()
  await paste('text/html', `<p>${LONG}</p><p>직접<br>바꾼 줄</p><ul><li><p>${LONG}</p></li></ul>`)
  const breaks = () => paper.locator('> p').first().locator('br:not(.ProseMirror-trailingBreak)').count()
  const width = () => page.locator('.writer .paper').evaluate(e => e.clientWidth)
  t('처음에는 PC 폭이고 줄을 바꾸지 않음', (await width()) > 800 && (await breaks()) === 0, await width())
  await button('모바일 화면')
  t('모바일 폭', (await width()) === 360, await width())
  const text = (await blocks())[1]
  await button('모바일 줄바꿈')
  const count = await breaks()
  t('줄을 바꿈', count >= 3, count)
  const lines = await paper
    .locator('> p')
    .first()
    .evaluate(p => {
      const range = document.createRange()
      range.selectNodeContents(p)
      return new Set([...range.getClientRects()].filter(r => r.width > 1).map(r => Math.round(r.top))).size
    })
  t('넣은 줄이 화면에서 다시 넘치지 않음', lines === count + 1, { lines, count })
  t('문장이 끝나면 줄을 바꿈', (await paper.locator('> p').first().innerText()).includes('있습니다. \n볼처럼'))
  t('목록도 줄을 바꿈', (await paper.locator('li br:not(.ProseMirror-trailingBreak)').count()) >= 3)
  await button('모바일 줄바꿈')
  t('다시 누르면 걷어 냄', (await breaks()) === 0 && (await blocks())[1] === text, await blocks())
  t('직접 바꾼 줄은 남음', (await blocks())[2] === 'P:직접\n바꾼 줄', await blocks())
  await button('모바일 줄바꿈')
  await wait(1000)
  await page.reload()
  await page.locator('.writer[aria-busy=false]').waitFor()
  t('새로 고쳐도 남음', (await breaks()) === count)
  t(
    '켜진 것을 알림',
    (await page.getByRole('button', { name: '모바일 줄바꿈' }).getAttribute('aria-pressed')) === 'true'
  )

  // 붙여 읽는 말
  await button('모바일 줄바꿈')
  const pairs = ['두세 가지', '할 수 있', '세 번', '3 가지']
  const filler = ['원인은', '크게', '보통', '치료', '방법을', '함께', '상황에', '따라']
  const texts = pairs.flatMap(pair =>
    filler.map((_, n) => `${filler.slice(0, n + 1).join(' ')} ${pair}습니다 그래서 확인합니다.`)
  )
  await block(1).click({ clickCount: 3 })
  await paste('text/html', texts.map(text => `<p>${text}</p>`).join(''))
  await button('모바일 줄바꿈')
  const all = await paper.locator('> p').allInnerTexts()
  t('줄을 바꾼 문단이 있음', all.filter(text => text.includes('\n')).length > 5, all)
  t('붙여 읽는 말은 나누지 않음', !all.some(text => /(두세|수|세|3) *\n/.test(text)), all)
}
