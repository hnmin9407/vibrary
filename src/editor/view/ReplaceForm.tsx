/** 찾을 말과 바꿀 말 */
import { useEffect, useState } from 'react'
import { PaneHead } from './fields'

const TextField = ({ label, value, set }: { label: string; value: string; set: (text: string) => void }) => (
  <label className="field boxed">
    <span>{label}</span>
    <input value={value} onChange={e => set(e.target.value)} />
  </label>
)
interface ReplaceFormProps {
  count: (find: string) => number
  replace: (find: string, to: string) => void
  /** 찾을 말이 바뀔 때와 화면을 닫을 때(빈 말) 알린다 */
  onFind?: (find: string) => void
}
export function ReplaceForm({ count, replace, onFind }: ReplaceFormProps) {
  const [find, setFind] = useState('')
  const [to, setTo] = useState('')
  const found = count(find)
  useEffect(() => {
    onFind?.(find)
    return () => onFind?.('')
  }, [find, onFind])
  return (
    <>
      <PaneHead title="찾아 바꾸기" />
      <form
        className="replace"
        onSubmit={e => {
          e.preventDefault()
          if (found) replace(find, to)
        }}
      >
        <TextField label="찾을 말" value={find} set={setFind} />
        <TextField label="바꿀 말" value={to} set={setTo} />
        <button className="btn" disabled={!found}>
          모두 바꾸기 ({found})
        </button>
      </form>
    </>
  )
}
