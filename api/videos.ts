/** 유튜브 채널의 영상 목록. 브라우저에서는 유튜브의 목록을 바로 읽을 수 없어 서버에서 대신 읽는다 */
export interface Video {
  id: string
  title: string
  about: string
}
const HOME = 'https://www.youtube.com'
/** 채널의 주소에서 사이트 이름 뒤에 오는 길 */
const CHANNEL = /^\/(@[\p{L}\p{N}._·-]+|(channel|c|user)\/[\p{L}\p{N}._-]+)$/u
/** 영상, 인기 영상, 쇼츠, 올린 것 모두의 목록의 앞 글자. 뒤에는 채널 id가 온다 */
const LISTS = ['UULF', 'UULP', 'UUSH', 'UU']
const ABOUT_MAX = 100
/** 같은 채널을 다시 묻지 않는 시간(초) */
const KEEP = 3600

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name])

async function read(address: string) {
  const response = await fetch(address)
  return response.ok ? response.text() : ''
}
/** 앞의 UC를 뺀 채널 id */
async function idOf(path: string) {
  const id = /^\/channel\/UC([\w-]{22})$/.exec(path)
  return (id ?? /"externalId":"UC([\w-]{22})"/.exec(await read(HOME + encodeURI(path))))?.[1]
}
const videosIn = (feed: string): Video[] =>
  feed
    .split('<entry>')
    .slice(1)
    .map(entry => {
      const inside = (tag: string) => decode(new RegExp(`<${tag}>([^<]*)`).exec(entry)?.[1] ?? '')
      const about = inside('media:description').replace(/\s+/g, ' ').slice(0, ABOUT_MAX)
      return { id: inside('yt:videoId'), title: inside('title'), about }
    })

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get('channel') ?? ''
  const id = CHANNEL.test(path) && (await idOf(path))
  if (!id) return Response.json([], { status: 404 })
  const feeds = await Promise.all(LISTS.map(list => read(`${HOME}/feeds/videos.xml?playlist_id=${list}${id}`)))
  const videos = new Map(feeds.flatMap(videosIn).map(video => [video.id, video]))
  if (!videos.size) return Response.json([], { status: 502 })
  return Response.json([...videos.values()], { headers: { 'cache-control': `s-maxage=${KEEP}` } })
}
