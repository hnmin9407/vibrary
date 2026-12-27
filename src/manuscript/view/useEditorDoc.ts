import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'

/** 지금 원고. 바뀔 때마다 다시 그린다 */
export const useEditorDoc = (editor: Editor) =>
  useEditorState({ editor, selector: ({ editor }) => editor.state.doc, equalityFn: Object.is })
