/** 원고를 쓰는 곳 */
import { useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { EditorContent } from '@tiptap/react'
import type { Writer } from '../../writing/useWriter'
import { RewriteBox } from '../../writing/view/RewriteBox'
import { BlockHandle } from './BlockHandle'
import { FormatBar } from './FormatBar'
import { useEdgeScroll } from './useEdgeScroll'
import { ScreenTools, type Screen } from './ScreenTools'

export function Paper({ editor, writer }: { editor: Editor; writer: Writer }) {
  const area = useRef<HTMLDivElement>(null)
  useEdgeScroll(area)
  const [screen, setScreen] = useState<Screen>('pc')
  return (
    <main className="desk">
      <FormatBar editor={editor}>
        <ScreenTools editor={editor} screen={screen} setScreen={setScreen} />
      </FormatBar>
      <div className="scroll" ref={area}>
        <div className="paper" data-screen={screen}>
          <EditorContent editor={editor} />
          <BlockHandle editor={editor} area={area} />
          <RewriteBox key={screen} editor={editor} writer={writer} />
        </div>
      </div>
    </main>
  )
}
