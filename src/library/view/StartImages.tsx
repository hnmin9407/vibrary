/** 이미지를 아직 시작하지 않은 작업의 이미지 탭. 원고가 있으면 AI로 만들지, 직접 만들지 고른다 */
import { leaveAgain, makePlan, stop, useJob } from '../../imaging/job'
import { ImageDesk } from '../../imaging/view/ImageDesk'
import { Loading } from '../../editor/view/Loading'
import { Papers } from '../../editor/view/Papers'
import { isBlank } from '../../manuscript/title'
import { useOpenWork } from '../open'
import { switchPart } from '../place'
import { startImages } from '../store'
import { WorkBar } from './WorkBar'

export function StartImages() {
  const { id, manuscript, brief } = useOpenWork()
  const { again, planning, since } = useJob(id)
  const blank = isBlank(manuscript)
  return (
    <div className="app start-images">
      <WorkBar part="doc" current={{}} problem={null}>
        {null}
      </WorkBar>
      {planning ? (
        <Loading label="이미지를 구성하는 중" since={since} stop={() => stop(id)} />
      ) : !blank && brief?.images ? (
        <ImageDesk id={id} plan={brief.images} />
      ) : (
        <main className="empty">
          <Papers />
          <h2>{blank ? '아직 원고가 없습니다' : again ? '이미지를 다시 만듭니다' : '아직 이미지가 없습니다'}</h2>
          {!again && <p>{blank ? '원고를 생성하거나 작성해 주세요' : '원고로 생성하거나 직접 만들어 주세요'}</p>}
          <div>
            {blank && (
              <button className="btn" onClick={() => switchPart(id, 'manuscript')}>
                원고 만들기
              </button>
            )}
            {!blank && (
              <button className="btn main" onClick={() => makePlan(id)}>
                AI로 만들기
              </button>
            )}
            {again ? (
              <button className="btn" onClick={() => leaveAgain(id)}>
                돌아가기
              </button>
            ) : (
              <button className="btn" onClick={() => startImages(id)}>
                직접 만들기
              </button>
            )}
          </div>
        </main>
      )}
    </div>
  )
}
