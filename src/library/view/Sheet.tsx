/** 종이의 폭. 모서리와 글줄은 이 폭에 맞춘다 */
export const SHEET_W = 206
export const SHEET_ROUND = 36
/** 글줄: 위, 길이 */
const LINES = [
  [50, 96],
  [80, 58],
  [109, 119]
]
/** 글이 적힌 종이 한 장. 폴더 그림과 문서 그림이 함께 쓴다 */
export const Sheet = ({ h }: { h: number }) => (
  <>
    <rect className="doc-sheet" width={SHEET_W} height={h} rx={SHEET_ROUND} />
    {LINES.map(([y, length]) => (
      <rect key={y} className="doc-line" x={25} y={y} width={length} height={9} rx={4.5} />
    ))}
  </>
)
