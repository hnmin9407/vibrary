/** 여러 줄을 쓰는 칸. 쓰는 대로 적용한다 */
import { useLayoutEffect, useRef } from 'react'

interface TextBoxProps {
  label: string
  /** 칸 위에 이름을 보일지 */
  named?: boolean
  /** 비워 둘 수 없는 칸 */
  required?: boolean
  value: string
  set: (text: string) => void
}
export function TextBox({ label, named, required, value, set }: TextBoxProps) {
  const box = useRef<HTMLTextAreaElement>(null)
  // 원고는 바뀐 값이 한 박자 늦게 돌아온다. 한글 조합이 끊기지 않게 쓰는 동안에는 칸이 값을 갖는다
  useLayoutEffect(() => {
    if (box.current!.value !== value) box.current!.value = value
  }, [value])
  return (
    <label className="text-box">
      {named && (
        <span>
          {label}
          {required && <em>필수 입력</em>}
        </span>
      )}
      <textarea
        ref={box}
        aria-label={label}
        aria-required={required}
        rows={1}
        defaultValue={value}
        onChange={e => set(e.target.value)}
      />
    </label>
  )
}
