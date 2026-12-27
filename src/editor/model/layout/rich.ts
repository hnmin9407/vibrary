/** 레이아웃이 그리는 글의 부분 꾸밈. 글을 고칠 때와 같은 형식으로 만든다 */
import { toHtml } from '../runs'

export const italic = (t: string) => toHtml([{ t, s: { it: true } }])
