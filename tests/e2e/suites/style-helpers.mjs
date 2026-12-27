/** 글 꾸밈 시험이 함께 쓰는 도구 */
export const T = "s.els.push(C.text('가나다라 마바사', 200, 300, { id: 'a', fs: 60, fw: 500, color: '#1d2429' }))"
export const P = 'Pretendard Variable'
export const N = 'Noto Serif KR'
export const styleTools = ({ page, wait, dbl, choose }) => {
  const panel = () =>
    page.evaluate(() => {
      const q = s => document.querySelector('.props ' + s)
      return {
        ff: q('[aria-label="글꼴"]').value,
        fw: q('[aria-label="굵기"]').value,
        fs: q('input[aria-label="크기"]').value,
        color: q('[aria-label="글자색"] b').textContent.toLowerCase(),
        hl: q('[aria-label="형광펜"] b').textContent.toLowerCase(),
        ul: q('[aria-label="밑줄"]').getAttribute('aria-pressed'),
        b: q('[aria-label="굵게"]').getAttribute('aria-pressed')
      }
    })
  /** 화면에 실제로 그려진 글자별 모양 */
  const drawn = () =>
    page.evaluate(() => {
      const o = [],
        w = document.createTreeWalker(document.querySelector('[data-slide] [data-el]'), NodeFilter.SHOW_TEXT)
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const c = getComputedStyle(n.parentElement)
        if (n.textContent)
          o.push(
            [
              n.textContent,
              c.fontFamily.split(',')[0].replace(/"/g, ''),
              c.fontWeight,
              Math.round(parseFloat(c.fontSize) * 10) / 10,
              c.color,
              n.parentElement.closest('[style*="--mark"]') ? 'hl' : '',
              /underline/.test(c.textDecorationLine) ? 'ul' : ''
            ].join('|')
          )
      }
      return o
    })
  const font = v => choose('글꼴', v),
    weight = v => choose('굵기', v)
  const sizeTo = async v => {
    await page.getByLabel('크기', { exact: true }).fill(v)
    await page.keyboard.press('Enter')
  }
  const edit = () => dbl(300, 340)
  const drag3 = async () => {
    await edit()
    await page.keyboard.press('Home')
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight')
    await wait(30)
  }
  return { panel, drawn, font, weight, sizeTo, edit, drag3 }
}
