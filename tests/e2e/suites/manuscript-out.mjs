/** 원고를 네이버용으로 복사하고 .docx로 저장한다 */
import { readFileSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'
import { openManuscript } from './writing.mjs'

export default async h => {
  const { page, t, button } = h
  const { block, paste } = await openManuscript(h)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await block(0).click()
  await page.keyboard.type('내보낼 제목')
  await page.keyboard.press('Enter')
  await paste(
    'text/html',
    '<p><b>굵은</b> 글 &lt;1&gt;</p><p>[이미지1]</p><h2>소제목</h2><blockquote><p>인용</p></blockquote><ol><li><p>하나</p></li></ol><table><tr><th><p>칸</p></th></tr></table><p>[플레이스 지도]</p><p>끝</p>'
  )
  const copy = async name => {
    await button('복사')
    await page.getByRole('menuitem', { name, exact: true }).click()
    await page.locator('.toast[data-on=true]').waitFor()
    return page.evaluate(async () => {
      const [item] = await navigator.clipboard.read()
      const read = async type =>
        item.types.includes(type) ? (await (await item.getType(type)).text()).replaceAll('\r\n', '\n') : ''
      return { html: await read('text/html'), text: await read('text/plain') }
    })
  }
  const { html, text } = await copy('본문')
  t('본문에 제목은 넣지 않음', !html.includes('내보낼 제목'))
  t('굵기와 특수 글자', html.includes('<b>굵은</b>') && html.includes('&lt;1&gt;'), html)
  t(
    '인용구, 목록, 표',
    ['<blockquote', '<ol', '<table', '<th'].every(tag => html.includes(tag)),
    html
  )
  t('자리는 이름으로', text.includes('[이미지1]') && text.includes('[플레이스 지도]'), text)
  t('블록 사이는 한 줄', text.startsWith('굵은 글 <1>\n\n[이미지1]\n\n소제목'), text)
  t('제목 복사', (await copy('제목')).text === '내보낼 제목')

  const waiting = page.waitForEvent('download', { timeout: 15000 })
  await button('.docx 저장')
  const file = await waiting
  t('파일 이름', file.suggestedFilename() === '내보낼 제목 원고.docx', file.suggestedFilename())
  const xml = strFromU8(unzipSync(readFileSync(await file.path()))['word/document.xml'])
  t(
    '.docx에 모두 들어 있음',
    ['내보낼 제목', '굵은', '[이미지1]', '소제목', '인용', '하나', '칸', '끝'].every(s => xml.includes(s))
  )
  t('.docx의 표와 지도 자리', xml.includes('<w:tbl>') && /FF0000[\s\S]{0,200}플레이스 지도/i.test(xml))
}
