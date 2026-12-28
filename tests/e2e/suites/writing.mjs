/** 원고 시험들이 함께 쓰는 도구 */
export async function openManuscript({ page, tab }) {
  await tab('작업', '원고')
  await page.locator('.writer[aria-busy=false]').waitFor()
  const paper = page.locator('.writer .tiptap')
  return {
    paper,
    block: i => paper.locator('> *').nth(i),
    /** 블록의 종류와 글 */
    blocks: () =>
      paper.evaluate(el =>
        [...el.children].map(b => {
          const place = b.querySelector('.spot')
          return place ? `[${place.ariaLabel}]` : `${b.tagName}:${b.innerText.trim()}`
        })
      ),
    /** 다른 곳에서 복사한 글을 붙여 넣는다 */
    paste: (type, text) =>
      paper.evaluate(
        (el, [type, text]) => {
          const clipboardData = new DataTransfer()
          clipboardData.setData(type, text)
          el.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
        },
        [type, text]
      )
  }
}

const PLAN = {
  angle: '부위로 나누기',
  opening: '환자의 질문',
  title: '울쎄라 통증, 어디가 가장 아플까요?',
  sections: [
    { group: '통증이 다른 까닭', heading: '턱선', gist: '뼈와 가까운 곳' },
    { group: '', heading: '볼', gist: '지방이 두꺼운 곳' }
  ],
  closing: '나에게 맞는 선택'
}
export const PLANS = [PLAN, { ...PLAN, angle: '원인으로 나누기' }, { ...PLAN, angle: '오해와 사실' }]
export const DRAFT = {
  title: '울쎄라 통증, 어디가 가장 아플까요?',
  blocks: [
    { kind: 'question', text: '울쎄라, 많이 아픈가요?' },
    { kind: 'paragraph', text: '안녕하세요.\n**턱선**이 더 아플 수 있습니다.' },
    { kind: 'doctor', text: '설명하는 모습' },
    { kind: 'slide', text: '표지' },
    { kind: 'group', text: '통증이 다른 까닭' },
    { kind: 'paragraph', text: '자세한 과정은 영상으로 보시면 이해가 쉽습니다.' },
    { kind: 'youtube', text: 'bbbbbbbbbbb' },
    { kind: 'heading', text: '턱선' },
    { kind: 'illustration', text: '턱선의 단면' },
    { kind: 'list', text: '- 마취\n- 냉각' },
    { kind: 'table', text: '', rows: [['부위', '정도'], ['턱선']] }
  ]
}
const items = [
  { icon: 'Sun', title: '자외선', body: '하루 두 번 바르기' },
  { icon: '없는 것', title: '수분', body: '세안 뒤 바로' }
]
/** 원고로 구성한 이미지. 부탁한 차례와 다르게, 쓰지 못할 값도 섞어 답한다 */
export const SHOTS = [
  { kind: 'doctor', layout: 'blank', title: '쓰지 않을 글', prompt: '상담하는 손' },
  { kind: 'slide', layout: 'cover-photo', lead: '울쎄라', title: '<b>통증</b>이 걱정될 때', prompt: '밝은 진료실' },
  { kind: 'slide', layout: '없는 레이아웃', title: '턱선', prompt: '턱선을 짚는 손' },
  { kind: 'slide', layout: 'summary', title: '**정리**', items, prompt: '쓰지 않을 그림' },
  {
    kind: 'illustration',
    layout: 'definition',
    title: '피부의 단면',
    items,
    prompt: '피부 단면',
    ratio: '16:9',
    labels: ['표피', '진피', '표피']
  }
]
/** Gemini 대신 답한다. 받은 요청을 모으고, answer가 돌려주는 답을 보낸다 */
export async function fakeGemini(page, answer) {
  const asked = []
  await page.route('https://generativelanguage.googleapis.com/**', async route => {
    const request = route.request()
    const body = request.postDataJSON()
    asked.push({ key: request.headers()['x-goog-api-key'], ...body })
    const { status = 200, json, image, wait = 0 } = answer(body)
    await new Promise(done => setTimeout(done, wait))
    const steps = [
      { type: 'thought', content: [{ type: 'text', text: '생각' }] },
      {
        type: 'model_output',
        content: [image ? { type: 'image', data: image } : { type: 'text', text: JSON.stringify(json) }]
      }
    ]
    await route.fulfill({ status, json: status === 200 ? { status: 'completed', steps } : json }).catch(() => {})
  })
  return asked
}

/** Claude 대신 답한다. 모델의 정보를 물으면 그대로 알리고, 글은 answer가 돌려주는 답을 조각으로 흘려보낸다 */
export async function fakeClaude(page, answer) {
  const asked = []
  await page.route('https://api.anthropic.com/**', async route => {
    const request = route.request()
    const body = request.postDataJSON()
    const { status = 200, json, stop = 'end_turn' } = answer(body)
    asked.push({ key: request.headers().authorization?.replace('Bearer ', ''), ...body })
    if (status !== 200) return route.fulfill({ status, json: { type: 'error', error: { type: 'error', message: '' } } })
    if (!body) return route.fulfill({ json: { type: 'model', id: request.url().split('/').at(-1) } })
    const message = { id: 'msg', type: 'message', role: 'assistant', model: body.model, content: [] }
    const usage = { input_tokens: 1, output_tokens: 1 }
    const events = [
      { type: 'message_start', message: { ...message, stop_reason: null, stop_sequence: null, usage } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: JSON.stringify(json) } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage },
      { type: 'message_stop' }
    ]
    const lines = events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    await route.fulfill({ contentType: 'text/event-stream', body: lines.join('') })
  })
  return asked
}
