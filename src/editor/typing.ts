/** 단축키를 누른 곳이 값을 넣는 칸인지 */
const matches = (target: EventTarget | null, selector: string) =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches(selector))
export const isField = (t: EventTarget | null) => matches(t, 'input,textarea,select')
/** 글자를 치는 칸에서는 브라우저의 원래 단축키를 쓴다 */
export const isTyping = (t: EventTarget | null) =>
  matches(t, 'textarea,input:not([type=range]):not([type=color]):not([type=checkbox])')
