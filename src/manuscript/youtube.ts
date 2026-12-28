/** 유튜브 주소를 원고 안에서 재생할 수 있는 주소로 바꾼다 */
const PLAYER = 'https://www.youtube-nocookie.com/embed'
const ID = /^[\w-]{11}$/
/** 영상의 id가 바로 뒤에 오는 길 */
const VIDEO_PATHS = ['shorts', 'live', 'embed']

/** 유튜브의 주소가 아니면 undefined */
function urlOf(link: string) {
  const url = URL.parse(/^https?:/.test(link.trim()) ? link.trim() : `https://${link.trim()}`)
  const host = url?.hostname.replace(/^(www|m)\./, '')
  return url && (host === 'youtube.com' || host === 'youtu.be') ? { url, host } : undefined
}
export const videoLink = (id: string) => `https://youtu.be/${id}`
const CHANNEL = /^\/(@[^/]+|(channel|c|user)\/[^/]+)/
/** 채널을 가리키는 길. '/@이름'처럼 적힌다. 이름만 적은 '@이름'도 읽는다. 채널의 주소가 아니면 undefined */
export function channelIn(link: string) {
  const handle = link.trim().startsWith('@') ? `youtube.com/${link.trim()}` : link
  return CHANNEL.exec(decodeURI(urlOf(handle)?.url.pathname ?? ''))?.[0]
}

/** 영상이나 재생 목록, 채널 id를 알 수 없는 주소면 undefined */
export function embedOf(link: string): string | undefined {
  const { url, host } = urlOf(link) ?? {}
  if (!url) return
  const [first = '', second = ''] = url.pathname.slice(1).split('/')
  const byPath = host === 'youtu.be' ? first : VIDEO_PATHS.includes(first) && second
  const id = byPath || url.searchParams.get('v') || ''
  if (ID.test(id)) return `${PLAYER}/${id}`
  // 채널에 올린 모든 영상은 채널 id의 앞 글자만 다른 재생 목록이다
  const uploads = first === 'channel' && second.startsWith('UC') ? `UU${second.slice(2)}` : ''
  const list = url.searchParams.get('list') || uploads
  if (/^[\w-]+$/.test(list)) return `${PLAYER}/videoseries?list=${list}`
}
