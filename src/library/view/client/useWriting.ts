/** 거래처 하나의 병원 정보와 원고 설정 */
import { writingOf } from '../../../writing/assignment'
import type { Writing } from '../../../writing/types'
import { editDraft } from '../../draft'
import type { Client } from '../../store'

type Text = Exclude<keyof Writing, 'extras' | 'endings' | 'order'>

export function useWriting(client: Client) {
  const writing = writingOf(client)
  const set = (patch: Partial<Writing>) => editDraft(client.id, { writing: { ...writing, ...patch } })
  /** 글 칸 하나와 잇는다 */
  const bind = (name: Text) => ({ value: writing[name], set: (text: string) => set({ [name]: text }) })
  /** 주소를 적는 칸. 빈칸은 뺀다 */
  const bindLink = (name: Text) => ({
    value: writing[name],
    set: (text: string) => set({ [name]: text.replace(/\s/g, '') })
  })
  return { writing, set, bind, bindLink }
}
