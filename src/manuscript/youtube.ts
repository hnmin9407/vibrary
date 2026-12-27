/** 유튜브 주소를 원고 안에서 재생할 수 있는 주소로 바꾼다 */
const PLAYER = 'https://www.youtube-nocookie.com/embed'
const ID = /^[\w-]{11}$/
/** 영상의 id가 바로 뒤에 오는 길 */
const VIDEO_PATHS = ['shorts', 'live', 'embed']

const urlOf = (link: string) => URL.parse(/^https?:/.test(link) ? link : `https://${link}`)

/** 영상이나 재생 목록, 채널 id를 알 수 없는 주소면 undefined */
export function embedOf(link: string): string | undefined {
  const url = urlOf(link.trim())
  const host = url?.hostname.replace(/^(www|m)\./, '')
  if (!url || (host !== 'youtube.com' && host !== 'youtu.be')) return
  const [first = '', second = ''] = url.pathname.slice(1).split('/')
  const byPath = host === 'youtu.be' ? first : VIDEO_PATHS.includes(first) && second
  const id = byPath || url.searchParams.get('v') || ''
  if (ID.test(id)) return `${PLAYER}/${id}`
  // 채널에 올린 모든 영상은 채널 id의 앞 글자만 다른 재생 목록이다
  const uploads = first === 'channel' && second.startsWith('UC') ? `UU${second.slice(2)}` : ''
  const list = url.searchParams.get('list') || uploads
  if (/^[\w-]+$/.test(list)) return `${PLAYER}/videoseries?list=${list}`
}
