/** 이미지나 지도가 들어갈 자리. 이미지면 같은 차례의 슬라이드를 보인다 */
import { useMemo } from 'react'
import { NodeViewWrapper, useEditorState, type ReactNodeViewProps } from '@tiptap/react'
import { useOpenClient, useOpenWork } from '../../library/open'
import { Cover } from '../../library/view/Cover'
import { TextBox } from '../../editor/view/TextBox'
import { imageNumber, isImage, photosFor, placeName } from '../places'

export function PlaceView({ editor, node, getPos, selected, updateAttributes }: ReactNodeViewProps) {
  const number = useEditorState({
    editor,
    selector: ({ editor }) => imageNumber(editor.state.doc, getPos() ?? 0)
  })
  return (
    <NodeViewWrapper className="spot" data-drag-handle>
      {isImage(node) && <SlideThumb number={number} />}
      {!isImage(node) && (
        <ClinicPhoto
          name={node.attrs.name}
          chosen={node.attrs.photo}
          choosing={editor.isEditable && selected}
          choose={photo => updateAttributes({ photo })}
        />
      )}
      <span>{placeName(node, number)}</span>
      {node.attrs.note != null && (
        <TextBox label="담을 내용" value={node.attrs.note} set={note => updateAttributes({ note })} />
      )}
    </NodeViewWrapper>
  )
}
interface ClinicPhotoProps {
  name: string
  chosen: string | null
  /** 고르는 칸을 펼칠지. 아직 고르지 않았으면 늘 펼친다 */
  choosing: boolean
  choose: (id: string) => void
}
function ClinicPhoto({ name, chosen, choosing, choose }: ClinicPhotoProps) {
  const photos = photosFor(name, useOpenClient())
  const photo = photos.find(p => p.id === chosen)
  return (
    <>
      {photo && <img className="cover" src={photo.src} alt="" />}
      {(choosing || !photo) && photos.length > 0 && (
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
function SlideThumb({ number }: { number: number }) {
  const { doc } = useOpenWork()
  const slide = doc.slides[number - 1]
  const cover = useMemo(() => slide && { ...doc, slides: [slide] }, [doc, slide])
  return cover ? <Cover doc={cover} /> : null
}
