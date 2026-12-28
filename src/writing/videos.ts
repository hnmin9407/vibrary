/** 거래처의 유튜브 채널에 있는 영상들 */
import type { Video } from '../../api/videos'
import { channelIn } from '../manuscript/youtube'

export async function videosOf(link: string, signal: AbortSignal): Promise<Video[]> {
  const channel = channelIn(link)
  if (!channel) throw new Error('채널의 주소가 아님')
  const response = await fetch(`/api/videos?${new URLSearchParams({ channel })}`, { signal })
  if (!response.ok) throw new Error('영상 목록을 읽지 못함')
  return (await response.json()) as Video[]
}
