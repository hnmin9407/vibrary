/** 파일로 내려받기 */
const RELEASE_MS = 60_000

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_MS)
}

/** 파일 이름에 쓸 수 없는 글자를 뺀다 */
export const fileName = (title: string) => title.replace(/[\\/:*?"<>|]/g, '').trim() || 'Vibrary'
