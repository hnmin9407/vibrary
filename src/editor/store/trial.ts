/** 고르기 전에 미리 보이기. 확정하지 않은 모습은 저장과 되돌리기에 남지 않는다 */
import { restoreText } from '../richtext'
import { cancel, divert } from './state'

/** 글꼴을 기다리는 동안 다른 값을 가리켰으면 앞의 것은 보이지 않는다 */
let turn = 0
function restore() {
  restoreText()
  cancel()
}
/** 원래 모습으로 돌아간다 */
export function endTrial() {
  turn++
  restore()
}
/** 값을 바꾸는 동작을 그대로 받아, 원래 모습에서 바뀐 결과를 보이기만 한다. ready가 있으면 준비된 뒤에 보인다 */
export function tryOut(run: () => void, ready?: Promise<unknown>) {
  const mine = ++turn
  const show = () => {
    if (mine !== turn) return
    restore()
    divert(run)
  }
  if (ready) void ready.then(show)
  else show()
}
