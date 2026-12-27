/** 모든 레이아웃을 모든 비율로 만들어 본다 */
export default async ({ page, t }) => {
  const problems = await page.evaluate(async () => {
    const out = { 밖으로: [], 넘침: [], '겹치는 자리': [], '다시 배치': [], 내용: [], '글자 크기': [] }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    const texts = s => s.els.filter(e => e.type === 'text')
    for (const { h } of CONFIG.RATIOS) {
      const env = S.envOf({ ...S.get().doc, h })
      for (const layout of L.LAYOUTS) {
        const label = [h, layout.id].join(' ')
        const ref = L.defaultRef(layout.id)
        const s = L.layoutSlide(ref, {}, env)
        const outside = e => e.x < 0 || e.x + e.w > 1081 || e.y < 0 || e.y + env.measure(e).h > h + 1
        if (texts(s).some(outside)) out.밖으로.push(label)
        if (L.build(ref, {}, env).tight) out.넘침.push(label)
        if (new Set(s.els.map(e => L.slotKey(s, e))).size !== s.els.length) out['겹치는 자리'].push(label)
        if (new Set(texts(s).map(e => e.fs)).size > 3) out['글자 크기'].push(label)
        const again = L.rebase(s, { before: env, env })
        if (!same(again.els, s.els) || !same(again.groups, s.groups)) out['다시 배치'].push(label)
        const back = L.changeLayout(L.changeLayout(s, L.defaultRef('qna'), env), ref, env)
        const html = x => texts(x).map(e => e.html)
        if (!same(html(back), html(s))) out.내용.push(label)
      }
    }
    return { ...out, count: L.LAYOUTS.length }
  })
  t('레이아웃 39종과 빈 슬라이드', problems.count === 40, problems.count)
  t('글이 슬라이드 안에 있음', !problems.밖으로.length, problems.밖으로)
  t('예시 글이 칸을 넘치지 않음', !problems.넘침.length, problems.넘침)
  t('자리 이름이 겹치지 않음', !problems['겹치는 자리'].length, problems['겹치는 자리'])
  t('한 장의 글자 크기는 세 가지까지', !problems['글자 크기'].length, problems['글자 크기'])
  t('바꾼 것이 없으면 다시 배치해도 그대로', !problems['다시 배치'].length, problems['다시 배치'])
  t('레이아웃을 바꿨다 돌아와도 글이 그대로', !problems.내용.length, problems.내용)
}
