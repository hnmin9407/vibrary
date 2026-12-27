/** 이미지나 지도가 들어갈 자리. 만든 이미지가 있으면 같은 차례의 슬라이드를, 없으면 담을 내용을 보인다 */
import { useMemo } from 'react'
import { NodeViewWrapper, useEditorState, type ReactNodeViewProps } from '@tiptap/react'
import { useOpenClient, useOpenWork } from '../../library/open'
import type { Slide } from '../../editor/model/types'
import { Cover } from '../../library/view/Cover'
import { TextBox } from '../../editor/view/TextBox'
import { photoFor, photosFor, placeName, placeNumber, slideFor, VIDEO_PLACE } from '../places'
import { embedOf } from '../youtube'
import { PhotoSpot } from './PhotoSpot'

export function PlaceView({ editor, node, getPos, updateAttributes }: ReactNodeViewProps) {
  const { name, note, photo } = node.attrs
  const { doc, unstarted } = useOpenWork()
  const number = useEditorState({
    editor,
    selector: ({ editor }) => placeNumber(editor.state.doc, getPos() ?? 0)
  })
  const client = useOpenClient()
  const label = placeName(node, number)
  const slide = unstarted || photo ? undefined : slideFor(doc, name, number)
  const video = name === VIDEO_PLACE
  const playing = video ? embedOf(note ?? '') : undefined
  return (
    <NodeViewWrapper className="spot" data-drag-handle role="group" aria-label={label}>
      {playing && <Video src={playing} />}
      {slide && <SlideThumb slide={slide} />}
      {!slide && !playing && (
        <PhotoSpot
          name={label}
          photos={photosFor(name, client)}
          picture={photoFor(node, client, doc.theme)}
          chosen={photo}
          editable={editor.isEditable}
          choose={photo => updateAttributes({ photo })}
        />
      )}
      {(video || (note != null && !slide)) && (
        <TextBox
          label={video ? '영상 주소' : '담을 내용'}
          value={note ?? ''}
          set={note => updateAttributes({ note })}
        />
      )}
    </NodeViewWrapper>
  )
}
/** 바로 볼 수 있는 영상 하나나 재생 목록 */
function Video({ src }: { src: string }) {
  // YouTube는 어느 사이트에서 여는지 알아야 재생한다
  return (
    // YouTube는 스크립트와 자기 저장소를 함께 써야 재생되므로 sandbox로 가두지 못한다
    // oxlint-disable-next-line react/iframe-missing-sandbox
    <iframe
      className="cover"
      title="유튜브 영상"
      src={src}
      loading="lazy"
      allow="encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
function SlideThumb({ slide }: { slide: Slide }) {
  const { doc } = useOpenWork()
  const cover = useMemo(() => ({ ...doc, slides: [slide] }), [doc, slide])
  return <Cover doc={cover} />
}
