/** 이미지나 지도가 들어갈 자리. 만든 이미지가 있으면 그 슬라이드를, 없으면 담을 내용을 보인다 */
import { useMemo } from 'react'
import { NodeViewWrapper, useEditorState, type ReactNodeViewProps } from '@tiptap/react'
import { useOpenClient, useOpenWork } from '../../library/open'
import { switchImage } from '../../library/place'
import type { Slide } from '../../editor/model/types'
import { Cover } from '../../library/view/Cover'
import { TextBox } from '../../editor/view/TextBox'
import {
  CLINIC_PLACE,
  editedPhoto,
  photoFor,
  photosFor,
  placeName,
  placeNumber,
  slideFor,
  VIDEO_PLACE
} from '../places'
import { embedOf } from '../youtube'
import { PhotoSpot } from './PhotoSpot'

export function PlaceView({ editor, node, getPos, updateAttributes }: ReactNodeViewProps) {
  const { name, note, photo } = node.attrs
  const work = useOpenWork()
  const { id, doc, unstarted } = work
  const number = useEditorState({
    editor,
    selector: ({ editor }) => placeNumber(editor.state.doc, getPos() ?? 0)
  })
  const client = useOpenClient()
  const label = placeName(node, number)
  const slide = unstarted ? undefined : photo ? editedPhoto(node, work) : slideFor(doc, name, number)
  /** 이미지 편집기에서 열 것. 병원 이미지는 슬라이드가 없어도 만들어 연다 */
  const target = slide?.id ?? (name === CLINIC_PLACE && !unstarted ? photo : null)
  const picture = photoFor(node, client, doc.theme)
  const video = name === VIDEO_PLACE
  const playing = video ? embedOf(note ?? '') : undefined
  const link = (
    <TextBox
      named={video}
      label={video ? '영상 주소' : '담을 내용'}
      value={note ?? ''}
      set={note => updateAttributes({ note })}
    />
  )
  return (
    <NodeViewWrapper className="spot" data-drag-handle role="group" aria-label={label}>
      {playing ? (
        <Video src={playing} />
      ) : (
        <PhotoSpot
          name={label}
          photos={photosFor(name, client)}
          picture={slide ? <SlideThumb slide={slide} /> : picture && <img className="cover" src={picture.src} alt="" />}
          chosen={photo}
          editable={editor.isEditable}
          choose={photo => updateAttributes({ photo })}
          edit={target ? () => switchImage(id, target) : undefined}
        />
      )}
      {video && <div className="video-link">{link}</div>}
      {!video && note != null && !slide && link}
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
