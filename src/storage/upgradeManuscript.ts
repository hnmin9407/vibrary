/** 예전에 저장한 원고를 지금 형식으로 바꾼다 */
import type { JSONContent } from '@tiptap/core'

/** 이름이 바뀐 자리 */
const RENAMED: Record<string, string> = {
  '원장 컨셉 이미지': '병원 이미지',
  '병원 링크 카드': '홈페이지 바로가기 배너'
}

export function upgradeManuscript(manuscript: JSONContent): JSONContent {
  const content = manuscript.content?.map(node => {
    const name = node.type === 'place' && RENAMED[node.attrs?.name]
    return name ? { ...node, attrs: { ...node.attrs, name } } : node
  })
  return { ...manuscript, content }
}
