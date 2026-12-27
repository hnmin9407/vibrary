/** 이미지나 지도가 들어갈 자리. 만든 이미지가 있으면 같은 차례의 슬라이드를, 없으면 담을 내용을 보인다 */
import { useMemo } from 'react'
import { NodeViewWrapper, useEditorState, type ReactNodeViewProps } from '@tiptap/react'
import { useOpenClient, useOpenWork } from '../../library/open'
import type { Picture } from '../../editor/model/theme'
import type { Slide } from '../../editor/model/types'
import { Cover } from '../../library/view/Cover'
import { TextBox } from '../../editor/view/TextBox'
import { photoFor, photosFor, placeName, placeNumber, slideFor, VIDEO_PLACE } from '../places'
import { embedOf } from '../youtube'

export function PlaceView({ editor, node, getPos, selected, updateAttributes }: ReactNodeViewProps) {
  const { name, note, photo } = node.attrs
  const { doc, unstarted } = useOpenWork()
  const number = useEditorState({
    editor,
    selector: ({ editor }) => placeNumber(editor.state.doc, getPos() ?? 0)
  })
  const client = useOpenClient()
  const label = placeName(node, number)
  const slide = unstarted || photo ? undefined : slideFor(doc, name, number)
  const picture = photoFor(node, client, doc.theme)
  const video = name === VIDEO_PLACE
  const playing = video ? embedOf(note ?? '') : undefined
  return (
    <NodeViewWrapper className="spot" data-drag-handle role="group" aria-label={label}>
      {playing && <Video src={playing} />}
      {slide && <SlideThumb slide={slide} />}
      {!slide && (
        <ClinicPhoto
          name={name}
          picture={picture}
          chosen={photo}
          choosing={editor.isEditable && selected}
          choose={photo => updateAttributes({ photo })}
        />
      )}
      {!slide && !picture && !playing && <span>{label}</span>}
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
interface ClinicPhotoProps {
  name: string
  picture?: Picture
  chosen: string | null
  /** 고르는 칸을 펼칠지. 아직 고르지 않았으면 늘 펼친다 */
  choosing: boolean
  choose: (id: string) => void
}
function ClinicPhoto({ name, picture, chosen, choosing, choose }: ClinicPhotoProps) {
  const photos = photosFor(name, useOpenClient())
  return (
    <>
      {picture && <img className="cover" src={picture.src} alt="" />}
      {(choosing || !picture) && photos.length > 0 && (
        <div className="photo-choices" role="group" aria-label={`${name} 고르기`}>
          {photos.map(({ id, src }, i) => (
            <button key={id} aria-label={`${name} ${i + 1}`} aria-pressed={id === chosen} onClick={() => choose(id)}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </>
  )
}
function SlideThumb({ slide }: { slide: Slide }) {
  const { doc } = useOpenWork()
  const cover = useMemo(() => ({ ...doc, slides: [slide] }), [doc, slide])
  return <Cover doc={cover} />
}
