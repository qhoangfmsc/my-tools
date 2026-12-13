import { useEffect, useState } from 'react'
import { STAGES, type TrackedStage } from '../../shared/posts'
import { PAGE } from '../components/ui'
import { useJobSearch } from '../store'
import { PostPopup } from './PostDetail'
import { PostGrid } from './PostGrid'

export function ApplicationsTab() {
  const s = useJobSearch()
  const [stage, setStage] = useState<TrackedStage | ''>('')
  const refresh = s.refreshPosts
  useEffect(() => void refresh(), [refresh])
  const post = s.posts.find((p) => p.id === s.postId)

  const tracked = s.posts.filter((p) => p.stage !== 'found')
  const shown = tracked.filter((p) => !stage || p.stage === stage)
  const count = (id: TrackedStage) => tracked.filter((p) => p.stage === id).length
  return (
    <>
    <div className={PAGE}>
      <h1>Ứng tuyển</h1>
      {tracked.length > 0 ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={`chip text-[12px] ${stage ? '' : 'chip-on'}`} aria-pressed={!stage} onClick={() => setStage('')}>Tất cả {tracked.length}</button>
            {STAGES.map((x) => (
              <button key={x.id} type="button" className={`chip text-[12px] ${stage === x.id ? 'chip-on' : ''}`} aria-pressed={stage === x.id} onClick={() => setStage(x.id)}>
                {x.label} {count(x.id)}
              </button>
            ))}
          </div>
          <PostGrid key={stage} cards={shown.map((post) => ({ post }))} />
          {!shown.length && <p className="py-6 text-center text-neutral-500">Chưa có job nào ở bước này.</p>}
        </>
      ) : (
        <p className="py-6 text-center text-neutral-500">Chưa theo job nào. Ở tab Tìm việc, mở một job rồi bấm "Theo dõi" hoặc "Đã nộp".</p>
      )}
    </div>
    {post && <PostPopup key={post.id} post={post} />}
    </>
  )
}
