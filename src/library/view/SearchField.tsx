/** 왼쪽 메뉴의 검색. 단추를 누르면 칸이 펼쳐지고, 비운 채 벗어나면 다시 접힌다 */
import { useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { goLibrary } from '../place'
import { search, useLibrary } from '../store'

export function SearchField() {
  const find = useLibrary(s => s.find)
  const [focused, setFocused] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const open = focused || !!find
  const close = () => {
    if (find) search('')
    input.current!.blur()
  }
  return (
    <div className={`field side-search ${open ? 'boxed' : ''}`}>
      <IconButton label="검색" onClick={() => input.current!.focus()}>
        <Search size={16} />
      </IconButton>
      <input
        ref={input}
        aria-label="작업 찾기"
        tabIndex={open ? 0 : -1}
        value={find}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={e => {
          if (e.key === 'Escape') close()
        }}
        onChange={e => {
          search(e.target.value)
          goLibrary()
        }}
      />
      {open && (
        <IconButton label="검색 닫기" onClick={close}>
          <X size={14} />
        </IconButton>
      )}
    </div>
  )
}
