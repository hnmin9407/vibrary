/** Claude에 글을 부탁한다. 그림은 만들지 못한다 */
import type { Anthropic } from '@anthropic-ai/sdk'
import { CLAUDE_EFFORT, CLAUDE_TOKENS } from './config'
import { AiProblem, problemOf, splitPicture, unreached, type Request, type Sender } from './provider'

/** 거절한 요청을 다른 모델이 이어받게 한다 */
const FALLBACK = 'server-side-fallback-2026-07-01'
/** 이어받을 모델이 없는 모델 */
const ALONE = ['claude-haiku-5-5']

/** Claude를 쓸 때만 불러온다. 인증키는 사용자의 것이고 이 PC에만 있으므로 브라우저에서 바로 보낸다 */
async function connect<T>({ key, model }: Sender, work: (client: Anthropic) => Promise<T>, signal?: AbortSignal) {
  const { default: Anthropic, APIConnectionError, APIError } = await import('@anthropic-ai/sdk')
  try {
    return await work(new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }))
  } catch (e) {
    if (signal?.aborted) throw e
    if (e instanceof APIConnectionError) throw unreached('claude')
    if (e instanceof APIError && e.status) throw problemOf('claude', e.status, model)
    throw e
  }
}
/** 글을 만들지 않고 모델의 정보만 읽는다 */
export const check = (sender: Sender) => connect(sender, client => client.models.retrieve(sender.model))

function contentOf(text: string, picture?: string): Anthropic.Beta.BetaContentBlockParam[] {
  if (!picture) return [{ type: 'text', text }]
  const { type, data } = splitPicture(picture)
  const media_type = type as Anthropic.Beta.BetaBase64ImageSource['media_type']
  return [
    { type: 'image', source: { type: 'base64', media_type, data } },
    { type: 'text', text }
  ]
}
/** 정해 둔 모양의 글(JSON) */
export async function write({ system, input, picture, schema }: Request, sender: Sender, signal: AbortSignal) {
  const { transformJSONSchema } = await import('@anthropic-ai/sdk/lib/transform-json-schema')
  const { model } = sender
  const { content, stop_reason } = await connect(
    sender,
    client =>
      client.beta.messages
        .stream(
          {
            model,
            max_tokens: CLAUDE_TOKENS,
            // 지침은 구성안과 초안에 똑같이 보내므로 한 번 읽은 것을 다시 쓰게 한다
            system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
            messages: [{ role: 'user', content: contentOf(input, picture) }],
            output_config: {
              effort: CLAUDE_EFFORT,
              format: { type: 'json_schema', schema: transformJSONSchema(schema as { type: 'object' }) }
            },
            ...(!ALONE.includes(model) && { betas: [FALLBACK], fallbacks: 'default' as const })
          },
          { signal }
        )
        .finalMessage(),
    signal
  )
  if (stop_reason === 'refusal') throw new AiProblem('Claude가 요청을 받지 않음')
  // 모양을 지키지 못했거나 길이가 넘친 답은 쓰지 않는다
  if (stop_reason !== 'end_turn') return ''
  return content.findLast(block => block.type === 'text')?.text ?? ''
}
