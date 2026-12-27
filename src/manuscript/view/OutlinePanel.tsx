/** 소제목으로 나뉜 단락들. 누르면 그곳으로 가고, 끌면 단락째 옮긴다 */
import { useEffect, useRef } from 'react'
import SortableJs from 'sortablejs'
import type { Editor } from '@tiptap/core'
import { PaneHead } from '../../editor/view/fields'
import { countLetters, moveSection, sectionsOf } from '../blocks'
import { useEditorDoc } from './useEditorDoc'

const INTRO = '도입'
const UNNAMED = '소제목 없음'

export function OutlinePanel({ editor }: { editor: Editor }) {
  const doc = useEditorDoc(editor)
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const sortable = SortableJs.create(list.current!, {
      draggable: '.movable',
      animation: 150,
      direction: 'vertical',
      forceFallback: true,
      ghostClass: 'gap',
      onEnd: ({ item, oldIndex, newIndex }) => {
        if (oldIndex === newIndex) return
        // 줄의 순서는 원고를 따라 다시 그려지므로 끌기 전으로 돌려놓는다
        const rows = [...list.current!.children].filter(row => row !== item)
        list.current!.insertBefore(item, rows[oldIndex!] ?? null)
        editor.view.dispatch(moveSection(editor.state, oldIndex!, newIndex!))
      }
    })
    return () => sortable.destroy()
  }, [editor])
  const go = (pos: number) => {
    editor.commands.focus(pos + 1, { scrollIntoView: false })
    const block = editor.view.nodeDOM(pos)
    if (block instanceof HTMLElement) block.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  const { all, solid } = countLetters(doc)
  return (
    <>
      <PaneHead title="구성" />
      <ol className="scroll outline" ref={list} aria-label="구성">
        {sectionsOf(doc).map(({ name, blocks }, i) => (
          <li key={i} className={name == null ? undefined : 'movable'}>
            <button onClick={() => go(blocks[0].pos)}>{name == null ? INTRO : name || UNNAMED}</button>
          </li>
        ))}
      </ol>
      <dl className="letters">
        <dt>글자 수</dt>
        <dd>{all.toLocaleString()}</dd>
        <dt>공백 제외</dt>
        <dd>{solid.toLocaleString()}</dd>
      </dl>
    </>
  )
}
