/** 구성안과 초안을 부탁하고 기다리는 동안의 상태 */
import { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { toast } from '../editor/store'
import { useOpenClient, useOpenWork } from '../library/open'
import { editBrief } from '../library/store'
import { replaceManuscript } from '../manuscript/replace'
import { assignmentOf } from './assignment'
import { generate, GeminiProblem } from './gemini'
import { draftRequest, plansRequest } from './prompts'
import type { DraftAnswer, PlansAnswer } from './schemas'
import { toManuscript } from './toManuscript'
import type { Plan } from './types'
import { videosOf } from './videos'

/** 기다리는 동안 화면에 보이는 말 */
const LABELS = { plans: '구성안을 만드는 중', draft: '초안을 쓰는 중' }
interface Busy {
  label: string
  since: number
}

/** 영상을 읽지 못해도 초안은 쓴다 */
const channelVideos = (channel: string, signal: AbortSignal) =>
  videosOf(channel, signal).catch(e => {
    if (signal.aborted) throw e
    toast('유튜브 영상을 불러오지 못함')
    return []
  })

export function useWriter(editor: Editor) {
  const { id } = useOpenWork()
  const { theme } = useOpenClient()
  const [busy, setBusy] = useState<Busy | null>(null)
  const running = useRef<AbortController | null>(null)
  const stop = () => running.current?.abort()
  useEffect(() => () => running.current?.abort(), [])

  /** 다 되면 true */
  const run = async (what: keyof typeof LABELS, work: (signal: AbortSignal) => Promise<void>) => {
    stop()
    const mine = new AbortController()
    running.current = mine
    setBusy({ label: LABELS[what], since: Date.now() })
    try {
      await work(mine.signal)
      return true
    } catch (e) {
      if (!mine.signal.aborted) toast(e instanceof GeminiProblem ? e.message : '만들지 못함')
      return false
    } finally {
      if (running.current === mine) setBusy(null)
    }
  }
  return {
    busy,
    stop,
    makePlans: () =>
      run('plans', async signal => {
        const { plans } = await generate<PlansAnswer>(plansRequest(assignmentOf(id)), signal)
        await editBrief(id, { plans })
      }),
    writeDraft: (plan: Plan) =>
      run('draft', async signal => {
        const given = assignmentOf(id)
        const videos = given.extras.youtube ? await channelVideos(given.writing.channel, signal) : []
        const assignment = { ...given, videos }
        const answer = await generate<DraftAnswer>(draftRequest(assignment, plan), signal)
        await replaceManuscript(editor, id, toManuscript(answer, assignment, theme.main))
        await editBrief(id, { used: plan })
      })
  }
}
export type Writer = ReturnType<typeof useWriter>
