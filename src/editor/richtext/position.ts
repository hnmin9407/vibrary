/** 고치는 칸의 화면 위치(노드와 거리)와 글자 번호를 서로 바꾼다 */
export const lengthOf = (n: Node): number =>
  n.nodeType === 3
    ? n.textContent!.length
    : n.nodeName === 'BR'
      ? 1
      : [...n.childNodes].reduce((t, c) => t + lengthOf(c), 0)
export function toIndex(root: Node, at: Node, off: number): number {
  let n = at.nodeType === 3 ? off : [...at.childNodes].slice(0, off).reduce((t, c) => t + lengthOf(c), 0)
  for (let c = at; c !== root; c = c.parentNode!)
    for (let p = c.previousSibling; p; p = p.previousSibling) n += lengthOf(p)
  return n
}
function toPoint(root: Node, i: number): [Node, number] {
  let at: [Node, number] = [root, root.childNodes.length]
  const walk = (p: Node): boolean => {
    for (let k = 0; k < p.childNodes.length; k++) {
      const c = p.childNodes[k],
        n = lengthOf(c)
      if (c.nodeType === 3 && i <= n) {
        at = [c, i]
        return true
      }
      if (c.nodeName === 'BR' && i === 0) {
        at = [p, k]
        return true
      }
      if (c.nodeType === 1 && c.nodeName !== 'BR' && i <= n && walk(c)) return true
      if (c.nodeName === 'BR' || c.nodeType === 3 || i > n) i -= n
    }
    return false
  }
  walk(root)
  return at
}
export function rangeOf(root: Node, a: number, b: number): Range {
  const range = document.createRange()
  range.setStart(...toPoint(root, a))
  range.setEnd(...toPoint(root, b))
  return range
}
