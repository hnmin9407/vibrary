/** 서버와 맞추기. Firebase 대신 시험이 서버 노릇을 하고, 브라우저 둘이 PC 두 대가 된다 */
import { startWork } from '../harness.mjs'

/** 두 PC가 함께 쓰는 서버 */
function createServer() {
  const rows = new Map()
  const photos = new Map()
  const server = { rows, photos, clock: 0, down: false }
  const guard = () => {
    if (server.down) throw new Error('끊김')
  }
  server.calls = {
    write: row => {
      guard()
      rows.set(`${row.kind}:${row.id}`, { ...row, changedAt: ++server.clock })
    },
    since: from => {
      guard()
      return { rows: [...rows.values()].filter(r => r.changedAt > from), until: server.clock }
    },
    putPhoto: (name, src) => {
      guard()
      photos.set(name, src)
    },
    getPhoto: name => {
      guard()
      return photos.get(name)
    },
    dropPhoto: name => {
      guard()
      photos.delete(name)
    }
  }
  return server
}
async function join(page) {
  await page.evaluate(async () => {
    const { connect } = await import('/src/storage/sync.ts')
    const ask =
      name =>
      (...args) =>
        window.server(name, args)
    const cloud = {
      ...Object.fromEntries(['write', 'putPhoto', 'getPhoto', 'dropPhoto'].map(name => [name, ask(name)])),
      follow: (since, tell) => {
        let from = since
        const poll = async () => {
          const news = await ask('since')(from).catch(() => null)
          if (news) {
            tell(news.rows, news.until, true)
            from = news.until
          }
          setTimeout(poll, 100)
        }
        void poll()
        return () => {}
      }
    }
    window.joined = await connect(cloud, {
      pulled: works => void B.pullWorks(works),
      failing: failing => (window.failing = failing)
    })
  })
}
const names = page => page.evaluate(() => B.library().clients.map(c => c.name))
const flush = page => page.evaluate(() => window.joined.flush())

export default async ({ page, t, wait, ready }) => {
  const server = createServer()
  const serve = target => target.exposeFunction('server', (name, args) => server.calls[name](...args))
  await serve(page)
  const until = async (target, check, arg) => {
    await target.waitForFunction(check, arg, { timeout: 4000 }).catch(() => {})
    return target.evaluate(check, arg)
  }

  // 서버가 없던 때에 만든 것
  const id = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 40 })
    const [client] = B.library().clients
    const src = canvas.toDataURL()
    await B.saveClient(client.id, { name: '첫 거래처', photos: [{ id: 'p', src, w: 40, h: 40 }] })
    return B.library().works[0].id
  })
  await join(page)
  t('이으면 있던 것을 모두 올림', await flush(page))
  const kinds = [...server.rows.values()].map(r => r.kind)
  t(
    '거래처, 작업, 사진이 서버에 있음',
    ['clients', 'works', 'photos'].every(k => kinds.includes(k)),
    kinds
  )
  t(
    '사진은 따로 한 번만',
    server.photos.size === 1 && !JSON.stringify([...server.rows.values()]).includes('data:image')
  )

  // 다른 PC
  const context = await page
    .context()
    .browser()
    .newContext({ viewport: { width: 1500, height: 1000 } })
  const other = await context.newPage()
  await serve(other)
  await other.goto(page.url().split('#')[0])
  await other.waitForFunction(() => window.B && document.querySelector('.library'))
  await join(other)
  t(
    '다른 PC에서 거래처를 받음',
    (await until(other, () => B.library().clients[0]?.name)) === '첫 거래처',
    await names(other)
  )
  t('사진도 받아 보임', await until(other, () => !!B.library().clients[0]?.photos[0].src.startsWith('data:image')))

  // 열어 둔 작업이 다른 PC에서 바뀜
  await other.evaluate(async id => {
    const { doc } = B.library().works.find(w => w.id === id)
    await B.saveWork(id, 'doc', { ...doc, slides: doc.slides.slice(0, 1) })
  }, id)
  await flush(other)
  t(
    '열어 둔 편집 화면도 새것으로',
    await until(page, () => S.get().doc.slides.length === 1 && document.querySelector('.editor').ariaBusy === 'false')
  )
  await ready()

  // 둘 다 고침
  server.down = true
  const rename = (target, title) =>
    target.evaluate(
      async ([id, title]) => {
        const { doc } = B.library().works.find(w => w.id === id)
        await B.saveWork(id, 'doc', { ...doc, slides: [{ ...doc.slides[0], id: title }] })
      },
      [id, title]
    )
  await rename(other, '먼저')
  await wait(30)
  await rename(page, '나중')
  t('끊기면 올리지 못했다고 알림', !(await flush(page)) && (await page.evaluate(() => window.failing)))
  server.down = false
  await flush(other)
  await wait(400)
  t('다시 이어지면 올림', (await flush(page)) && !(await page.evaluate(() => window.failing)))
  const slideOf = id => B.library().works.find(w => w.id === id).doc.slides[0].id
  t(
    '나중에 고친 쪽이 남음',
    (await until(other, id => B.library().works.find(w => w.id === id).doc.slides[0].id === '나중', id)) &&
      (await page.evaluate(slideOf, id)) === '나중'
  )
  const versions = await page.evaluate(async id => (await B.versionsOf(id, 'doc')).map(v => v.doc.slides[0].id), id)
  t('밀려난 쪽은 버전으로 남음', versions.includes('먼저'), versions)

  // 지우기
  await other.evaluate(() => B.removeClient(B.library().clients[0].id))
  await flush(other)
  t('지운 것은 다른 PC에서도 사라짐', await until(page, () => B.library().clients.length === 0), await names(page))
  await other.reload()
  await other.waitForFunction(() => window.B && document.querySelector('.library'))
  await wait(500)
  await join(other)
  await flush(other)
  t('쓰지 않는 사진은 서버에서도 지움', server.photos.size === 0, server.photos.size)

  // 로그아웃
  await page.evaluate(() => B.addClient())
  await flush(page)
  await page.evaluate(async () => (await import('/src/storage/sync.ts')).forget())
  await page.goto(page.url().split('#')[0])
  await page.reload()
  await page.waitForFunction(() => window.B && document.querySelector('.library'))
  t('로그아웃하면 이 PC에서 비움', (await names(page)).length === 0)
  await join(page)
  t('다시 이으면 돌아옴', await until(page, () => B.library().clients.length === 1), await names(page))
  await context.close()
  await startWork(page)
}
