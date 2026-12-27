/** 여러 개를 하나씩 더하는 칸. 더한 것은 칸 아래에 쌓인다. 쉼표로 이은 글로 저장한다 */
import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { IconButton } from '../../../editor/view/fields'

const split = (text: string) =>
  text
    .split(/[,\n]/)
    .map(part => part.trim())
    .filter(Boolean)

interface TagFieldProps {
  label: string
  value: string
  set: (text: string) => void
}
export function TagField({ label, value, set }: TagFieldProps) {
  const [draft, setDraft] = useState('')
  const tags = split(value)
  const save = (next: string[]) => set([...new Set(next)].join(', '))
  const add = (text: string) => {
    setDraft('')
    if (split(text).length) save([...tags, ...split(text)])
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    add(draft)
  }
  return (
    <>
      <div className="field boxed">
        <input
          aria-label={label}
          value={draft}
          onChange={e => (e.target.value.includes(',') ? add(e.target.value) : setDraft(e.target.value))}
          onBlur={() => add(draft)}
          onKeyDown={onKeyDown}
        />
      </div>
      {tags.length > 0 && (
        <div className="tags">
          {tags.map(tag => (
            <b key={tag}>
              {tag}
              <IconButton label={`${tag} 지우기`} onClick={() => save(tags.filter(other => other !== tag))}>
                <X size={13} />
              </IconButton>
            </b>
          ))}
        </div>
      )}
    </>
  )
}
