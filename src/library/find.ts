/** 찾는 말에 맞는 이름 고르기. 초성만 쓰거나 글자를 다 쓰지 않아도 찾는다 */
const INITIALS = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
const FINALS = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']
/** 입력기가 하나로 합친 자음 */
const PAIRS: Record<string, string> = {
  ㄳ: 'ㄱㅅ',
  ㄵ: 'ㄴㅈ',
  ㄶ: 'ㄴㅎ',
  ㄺ: 'ㄹㄱ',
  ㄻ: 'ㄹㅁ',
  ㄼ: 'ㄹㅂ',
  ㄽ: 'ㄹㅅ',
  ㄾ: 'ㄹㅌ',
  ㄿ: 'ㄹㅍ',
  ㅀ: 'ㄹㅎ',
  ㅄ: 'ㅂㅅ'
}
/** 뒤에 모음이 더 붙을 수 있는 모음의 차례와 그 개수(ㅗ → ㅘㅙㅚ, ㅜ → ㅝㅞㅟ, ㅡ → ㅢ) */
const GROWING: Record<number, number> = { 8: 3, 13: 3, 18: 1 }
const FIRST = 0xac00
const LAST = 0xd7a3
const PER_VOWEL = FINALS.length
const PER_INITIAL = 21 * PER_VOWEL
/** 글자 사이의 빈칸은 쓰지 않아도 된다 */
const GAP = '\\s*'

const between = (from: number, count: number) => `${String.fromCharCode(from)}-${String.fromCharCode(from + count - 1)}`
const escaped = (char: string) => char.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&')

/** 초성 하나는 그 초성으로 시작하는 모든 글자와 맞는다 */
function startsWith(consonant: string) {
  const at = INITIALS.indexOf(consonant)
  return at < 0 ? consonant : `[${consonant}${between(FIRST + at * PER_INITIAL, PER_INITIAL)}]`
}

/** 받침은 다음 글자의 초성일 수도 있다(맆 → 리프) */
function syllable(char: string, writing: boolean) {
  const code = char.charCodeAt(0)
  const final = (code - FIRST) % PER_VOWEL
  const open = code - final
  if (!final) {
    if (!writing) return char
    const vowel = Math.floor(((code - FIRST) % PER_INITIAL) / PER_VOWEL)
    return `[${between(open, PER_VOWEL * (1 + (GROWING[vowel] ?? 0)))}]`
  }
  const [head, tail] = PAIRS[FINALS[final]] ?? FINALS[final]
  const ways = [char, [String.fromCharCode(open), startsWith(head), ...(tail ? [startsWith(tail)] : [])].join(GAP)]
  if (tail) ways.push(String.fromCharCode(open + FINALS.indexOf(head)) + GAP + startsWith(tail))
  else if (writing)
    FINALS.forEach((f, i) => {
      if (PAIRS[f]?.[0] === head) ways.push(String.fromCharCode(open + i))
    })
  return `(?:${ways.join('|')})`
}

export function finder(find: string | null) {
  const word = (find ?? '').normalize('NFC').replace(/\s/g, '')
  const chars = [...word].flatMap(c => [...(PAIRS[c] ?? c)])
  const parts = chars.map((c, i) => {
    if (c >= String.fromCharCode(FIRST) && c <= String.fromCharCode(LAST)) return syllable(c, i === chars.length - 1)
    return INITIALS.includes(c) ? startsWith(c) : escaped(c)
  })
  const pattern = new RegExp(parts.join(GAP), 'i')
  return { word, matches: (name: string) => pattern.test(name.normalize('NFC')) }
}
