/** 실제 브라우저를 열어 마우스와 키보드로 조작하는 도구. 개발 서버가 켜져 있어야 한다. */
import { chromium } from 'playwright-core'

const URL = process.env.URL ?? 'http://localhost:5173'

/** 보관함에서 새 작업을 만들어 편집 화면을 연다 */
export async function startWork(page) {
  await page.goto(URL, { timeout: 20000 })
  await page.waitForFunction(() => window.B && document.querySelector('.library'))
  await page.evaluate(async () => {
    await B.addClient()
    await B.addWork(B.library().clients[0].id)
    await B.startImages(B.library().works[0].id)
    location.replace(`#/work/${B.library().works[0].id}`)
  })
  await page.waitForFunction(() => document.querySelector('.editor')?.ariaBusy === 'false')
  // 창이 다 커진 뒤에 자리를 잰다
  await page.waitForFunction(() => !document.querySelector('.window').getAnimations().length)
}

export async function open(viewport = { width: 1500, height: 1000 }) {
  const browser = await chromium.launch({ channel: 'msedge' })
  const page = await (await browser.newContext({ viewport })).newPage()
  page.setDefaultTimeout(5000)
  // 새 작업처럼 5장이 든 상태로 되돌린다
  await page.addInitScript(() => {
    window.openStarter = async () => {
      const { doc } = S.get()
      const next = await A.starterDoc(doc.theme, doc)
      S.commit(next, { cur: next.slides[0].id, sel: [] })
    }
  })
  // 카테고리는 접힌 채 열린다. 안의 칸을 시험하도록 처음 보일 때 한 번씩 펼친다
  await page.addInitScript(() => {
    const seen = new Set()
    const unfold = () => {
      for (const head of document.querySelectorAll('.editor .sec > h3 > [aria-expanded=false]')) {
        const name = head.closest('aside').className + head.textContent.replace(/\d+/, '')
        if (!seen.has(name)) {
          seen.add(name)
          head.click()
        }
      }
    }
    new MutationObserver(unfold).observe(document, { childList: true, subtree: true })
    window.unfoldAgain = () => {
      seen.clear()
      unfold()
    }
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()))
  const ready = async () => {
    await page.waitForFunction(() => document.querySelector('.editor')?.ariaBusy === 'false')
    await page.waitForFunction(() => window.S && window.A)
    await page.evaluate(() => {
      S.set({ pane: 'layers' })
      unfoldAgain()
    })
  }
  await startWork(page)
  await ready()
  return { browser, page, errors, ready }
}

export async function createHarness(name) {
  const { browser, page, errors, ready } = await open()
  const result = { name, ok: 0, failures: [] }
  const wait = ms => page.waitForTimeout(ms)
  /** 슬라이드 좌표를 화면 좌표로 바꾼다 */
  const at = (x, y) =>
    page.evaluate(
      ([x, y]) => {
        const r = document.querySelector('.page').getBoundingClientRect()
        const k = r.width / S.get().doc.w
        return { x: r.left + x * k, y: r.top + y * k }
      },
      [x, y]
    )
  const button = (name, within = page) => within.getByRole('button', { name, exact: true }).click()
  return {
    page,
    /** 모든 슬라이드에 적용되는 설정 */
    left: page.locator('.app:not([inert]) > .left'),
    /** 고른 것이나 지금 슬라이드의 설정 */
    props: page.locator('.props'),
    errors,
    ready,
    result,
    wait,
    at,
    t(label, passed, info = '') {
      if (passed) result.ok++
      else result.failures.push({ label, info })
    },
    near: (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance,
    close: () => browser.close(),
    sel: () => page.evaluate(() => S.get().sel),
    el: id => page.evaluate(i => S.slide().els.find(e => e.id === i), id),
    box: id => page.evaluate(i => U.unitBounds(S.slide(), i, S.measure), id),
    js: () => page.evaluate(() => JSON.stringify(S.get().doc)),
    button,
    /** 탭 묶음에서 하나를 고른다 */
    tab: (group, name, within = page) =>
      within.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click(),
    /** 카테고리 안에 접어 둔 칸을 모두 펼친다 */
    async unfold(within = page) {
      const folded = within.locator('.sub > [aria-expanded=false]')
      while (await folded.count()) await folded.first().click()
    },
    /** 목록을 열어 값을 고른다 */
    async choose(label, value, within = page) {
      await within.getByRole('combobox', { name: label, exact: true }).click()
      await page.locator(`.options:not(.leaving) [role=option][data-value="${value}"]`).click()
    },
    /** 색 칸을 열어 색을 고르고 닫는다 */
    async paint(label, name, within = page) {
      await button(label, within)
      await button(`${label} ${name}`, within)
      await button(label, within)
    },
    async click(x, y, options) {
      const p = await at(x, y)
      await page.mouse.click(p.x, p.y, options)
    },
    async dbl(x, y) {
      const p = await at(x, y)
      await page.mouse.dblclick(p.x, p.y)
      await wait(50)
    },
    async drag(x, y, x2, y2, modifier) {
      const a = await at(x, y)
      const b = await at(x2, y2)
      await page.mouse.move(a.x, a.y)
      await page.mouse.down()
      if (modifier) await page.keyboard.down(modifier)
      await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 })
      await page.mouse.move(b.x, b.y, { steps: 4 })
      await page.mouse.up()
      if (modifier) await page.keyboard.up(modifier)
    },
    /** 선택을 풀고, 다음 누르기가 두 번 누르기로 이어지지 않게 기다린다 */
    async none() {
      await page.evaluate(() => S.select([]))
      await wait(420)
    },
    /** 빈 슬라이드에서 새로 시작한다. make는 s(슬라이드)와 C(요소 만들기)를 쓰는 코드 */
    async reset(make) {
      await page.evaluate(code => {
        const s = { id: 's1', bg: '#fff', els: [], groups: {}, layout: L.BLANK, spare: {} }
        new Function('s', 'C', code)(s, C)
        S.load({ ...S.get().doc, w: 1080, h: 1080, theme: CONFIG.DEFAULT_THEME, slides: [s] })
      }, make)
      await wait(450)
    }
  }
}
