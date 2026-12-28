/** AI의 인증키를 확인하고 모델을 고르기. Gemini와 Claude의 답은 시험에서 정한다 */
import { DRAFT, fakeClaude, fakeGemini, openManuscript, PLANS } from './writing.mjs'

export default async h => {
  const { page, t, button, wait, left } = h
  let answer = {}
  const claude = await fakeClaude(page, body => ({
    json: body?.output_config.format.schema.properties.plans ? { plans: PLANS } : DRAFT,
    ...answer
  }))
  const gemini = await fakeGemini(page, () => ({ json: {} }))
  const toast = () => page.locator('.toast').innerText()
  const settings = page.locator('.settings')
  const row = name => settings.locator('.setting-row').filter({ hasText: `${name} API` })
  const models = settings.getByRole('combobox')
  const names = () => models.evaluateAll(all => all.map(e => e.innerText.replace('\n', ':')))
  const connect = async (name, key) => {
    await settings.getByLabel(`${name} 인증키`).fill(key)
    await button('연결 확인', row(name))
    await wait(500)
  }
  await page.evaluate(() => (location.hash = '#/settings'))
  await row('Claude').waitFor()
  t('연결하기 전에는 모델을 고르지 않음', (await models.count()) === 0)
  answer = { status: 401 }
  await connect('Claude', 'bad')
  t('맞지 않는 인증키', (await toast()) === 'Claude 인증키가 맞지 않음', await toast())
  t('확인하지 못하면 모델이 없음', (await models.count()) === 0)

  // Claude만
  answer = {}
  await connect('Claude', 'claude-key')
  t('Claude 연결 확인', (await toast()) === '연결됨' && claude.at(-1).key === 'claude-key', claude.at(-1))
  t('연결된 상태가 보임', (await row('Claude').locator('p').innerText()) === '연결됨')
  t(
    '글을 쓰는 일만 Claude로',
    (await names()).join() === '구성안:Opus 5.6,원고:Opus 5.6,이미지 구성:Opus 5.6',
    await names()
  )

  // 둘 다
  await connect('Gemini', 'gemini-key')
  t('Gemini를 더하면 그림도 고름', (await models.count()) === 4 && gemini.at(-1).key === 'gemini-key', await names())
  await models.first().click()
  const options = settings.getByRole('option')
  t(
    '두 곳의 모델을 함께 고름',
    (await settings.getByRole('group').locator('h4').allInnerTexts()).join() === 'Gemini,Claude' &&
      (await options.count()) === 8,
    await options.allInnerTexts()
  )
  await options.filter({ hasText: 'Sonnet 5.6' }).click()
  await models.nth(3).click()
  t('그림은 Gemini만', !(await options.allInnerTexts()).some(name => name.includes('Opus')))
  await page.keyboard.press('Escape')
  await button('저장')
  await wait(200)
  await settings.getByLabel('Claude 인증키').fill('other')
  t('인증키를 고치면 다시 확인', (await row('Claude').locator('p').innerText()) === '연결 안 됨')
  await settings.getByLabel('Claude 인증키').fill('claude-key')
  await button('연결 확인', row('Claude'))
  await wait(500)
  await button('저장')
  await wait(200)

  // 부탁하기
  await page.evaluate(() => (location.hash = `#/work/${B.library().works[0].id}/manuscript`))
  await page.reload()
  await openManuscript(h)
  await left.getByRole('textbox', { name: '키워드' }).fill('울쎄라')
  gemini.length = 0
  await button('구성안 만들기')
  await page.locator('.plan').waitFor()
  const { key, model, output_config, max_tokens, system } = claude.at(-1)
  t('고른 Claude 모델로 부탁', model === 'claude-sonnet-5-6' && key === 'claude-key' && !gemini.length, [
    model,
    key,
    gemini
  ])
  const { schema } = output_config.format
  t(
    '답의 모양을 Claude에 맞춤',
    schema.additionalProperties === false && !JSON.stringify(schema).includes('"maxItems":')
  )
  t('지침을 보냄', system[0].text.length > 500 && max_tokens > 16000)
  answer = { stop: 'schema_enforcement_failed' }
  await button('구성안 만들기')
  await wait(500)
  t('모양이 어긋난 답은 쓰지 않음', (await toast()) === 'Claude의 답이 완전하지 않음', await toast())
  answer = { stop: 'refusal' }
  await button('구성안 만들기')
  await wait(500)
  t('거절하면 알림', (await toast()) === 'Claude가 요청을 받지 않음', await toast())
}
