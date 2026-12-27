/** 모든 레이아웃을 한 장에 모아 저장한다: node tests/layouts.mjs <폴더> [무드] [바탕] [예시|긴 글] */
import { RATIOS } from '../src/editor/config.ts'
import { open } from './e2e/harness.mjs'

const [out, mood = 'basic', ground = 'pale', wanted] = process.argv.slice(2)
/** null이면 레이아웃의 예시 글. 긴 글은 예시보다 항목을 하나 더 넣는다 */
const CONTENTS = {
  예시: null,
  '긴 글': {
    lead: '환절기마다 반복되어 신경 쓰이는',
    title: '건조함과 붉은 기, 세안 습관부터 하나씩 점검해 보세요',
    sub: '기온과 습도가 빠르게 바뀌는 시기에는 평소와 같은 방법으로 씻어도 피부가 더 쉽게 건조해질 수 있습니다',
    foot: '증상이 이어지면 진료로 원인을 확인합니다',
    tag: '피부 장벽과 계절 관리',
    by: '병원 이름이 긴 피부과의원',
    headA: '도움이 되는 습관',
    headB: '잠시 쉬어 갈 습관',
    headC: '병원에서 할 일',
    items: Array.from({ length: 8 }, (_, i) => ({
      icon: 'Droplets',
      title: `물의 온도 ${i + 1}단계`,
      body: '뜨거운 물은 피부의 기름막을 씻어 냅니다',
      extra: '사람에 따라 다름',
      more: '하루 두 번까지'
    }))
  }
}

async function shoot({ name: ratio, h }, name) {
  const { browser, page, errors } = await open({ width: 1960, height: 900 })
  await page.evaluate(
    async ({ h, content, mood, ground }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 1500 })
      const g = canvas.getContext('2d')
      const sky = g.createLinearGradient(0, 0, 900, 1500)
      ;['#dfe9ea', '#a9bfc0', '#d8c3b0', '#7d8f8c'].forEach((c, i) => sky.addColorStop(i / 3, c))
      g.fillStyle = sky
      g.fillRect(0, 0, 1200, 1500)
      g.fillStyle = '#f1e4d8'
      g.arc(720, 620, 300, 0, 7)
      g.fill()
      const photo = { src: canvas.toDataURL('image/jpeg'), px: 50, py: 50 }
      const doc = { ...S.get().doc, h, theme: { ...CONFIG.DEFAULT_THEME, mood, ground } }
      await A.setTheme({ mood: doc.theme.mood })
      const env = S.envOf(doc)
      const slides = L.LAYOUTS.map(l => {
        const { sample } = l
        const count = Math.min((sample.items?.length ?? 0) + 1, l.items?.max ?? 0)
        const long = { ...content, sub: sample.sub && content?.sub, items: content?.items.slice(0, count) }
        const from = content ? long : sample
        const filled = { ...from, photo, photoB: photo, items: from.items?.map(i => ({ ...i, photo, photoB: photo })) }
        const { tight } = L.build(L.defaultRef(l.id), filled, env)
        return {
          ...L.layoutSlide(L.defaultRef(l.id), filled, env),
          name: L.arranged(l.id, env.mood).name + (tight ? ' (넘침)' : '')
        }
      })
      S.load({ ...doc, slides })
      await new Promise(resolve => setTimeout(resolve, 1500))
      const sheet = Object.assign(document.createElement('div'), { id: 'sheet' })
      sheet.style.cssText =
        'position:absolute;inset:0 auto auto 0;z-index:99;background:#ccc;display:grid;grid-template-columns:repeat(6,310px);gap:14px;padding:14px'
      document.querySelectorAll('.th .slide-frame').forEach((frame, i) => {
        const cell = document.createElement('div')
        const copy = frame.cloneNode(true)
        copy.style.width = '310px'
        copy.style.height = `${(310 * h) / 1080}px`
        copy.firstElementChild.style.transform = `scale(${310 / 1080})`
        cell.append(slides[i].name, copy)
        sheet.append(cell)
      })
      document.body.append(sheet)
      document.body.style.overflow = 'visible'
    },
    { h, content: CONTENTS[name], mood, ground }
  )
  await page
    .locator('#sheet')
    .screenshot({ path: `${out}/${mood}-${ground}-${ratio.replace(':', 'x')}-${name.replace(' ', '')}.png` })
  await browser.close()
  if (errors.length) console.log(ratio, name, errors)
}
const jobs = RATIOS.flatMap(ratio =>
  Object.keys(CONTENTS)
    .filter(name => !wanted || name === wanted)
    .map(name => shoot(ratio, name))
)
await Promise.all(jobs)
