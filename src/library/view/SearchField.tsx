/** 왼쪽 메뉴의 검색. 단추를 누르면 칸이 펼쳐지고 나머지 메뉴가 접혀 찾은 폴더만 남는다 */
import { useRef } from 'react'
import { Search, X } from 'lucide-react'
import { IconButton } from '../../editor/view/fields'
import { goLibrary } from '../place'
import { search, useLibrary } from '../store'

export function SearchField() {
  const find = useLibrary(s => s.find)
  const input = useRef<HTMLInputElement>(null)
  const open = find !== null
  const close = () => {
    search(null)
    input.current!.blur()
  }
  return (
    <div className={`field side-search ${open ? 'boxed' : ''}`}>
      <IconButton
        label="검색"
        onClick={() => {
          if (!open) {
            search('')
            goLibrary()
          }
          input.current!.focus()
        }}
      >
        <Search size={16} />
      </IconButton>
      <input
        ref={input}
        aria-label="작업 찾기"
        tabIndex={open ? 0 : -1}
        value={find ?? ''}
        onKeyDown={e => {
          if (e.key === 'Escape') close()
        }}
        onChange={e => search(e.target.value)}
      />
      {open && (
        <IconButton label="검색 닫기" onClick={close}>
          <X size={14} />
        </IconButton>
      )}
    </div>
  )
}
