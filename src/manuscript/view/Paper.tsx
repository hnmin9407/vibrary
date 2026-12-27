/** 원고를 쓰는 곳 */
import { useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { EditorContent } from '@tiptap/react'
import { BlockHandle } from './BlockHandle'
import { FormatBar } from './FormatBar'
import { ScreenTools, type Screen } from './ScreenTools'

export function Paper({ editor }: { editor: Editor }) {
  const paper = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState<Screen>('pc')
  return (
    <main className="desk">
      <FormatBar editor={editor}>
        <ScreenTools editor={editor} screen={screen} setScreen={setScreen} />
      </FormatBar>
      <div className="scroll">
        <div className="paper" data-screen={screen} ref={paper}>
          <EditorContent editor={editor} />
          <BlockHandle editor={editor} area={paper} />
        </div>
      </div>
    </main>
  )
}
