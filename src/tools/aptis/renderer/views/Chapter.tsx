/** Review a chapter: learned or not, the result, all the content. Self-study is the secondary button at the bottom. */
import { lessonById } from '../../shared/content'
import { topicOf } from '../../shared/content/path'
import { chapterScore, statusOf } from '../../shared/progress'
import { Back, PAGE } from '../components/ui'
import { useAptis } from '../store'
import { Overview } from './lesson/steps'
import { Badge, shortDate } from './status'

const STUDY = { done: 'Làm lại bài tập chương này', doing: 'Tự học tiếp chương này', new: 'Tự học chương này' }

export function Chapter({ id }: { id: string }) {
  const { progress, today, open } = useAptis()
  const lesson = lessonById.get(id)!
  const topic = topicOf(id)
  const status = statusOf(progress, id)
  const score = chapterScore(progress, id)
  const parts = progress.parts[id] ?? []
  const draft = progress.drafts[`${id}:write`]
  const facts = [
    status === 'done' && `Học ${shortDate(progress.learned[id]!, today).toLowerCase()}`,
    parts.length > 0 && `đã làm: ${parts.join(', ')}`,
    score !== null && `bài tập đúng ${Math.round(score * 100)}%`
  ].filter(Boolean)
  return (
    <>
      <div className="mx-auto w-full max-w-[820px] pb-2"><Back onClick={() => open(null)}>{topic?.title ?? 'Quay lại'}</Back></div>
      <div className={PAGE}>
        <div className="space-y-1 rounded-[22px] bg-gradient-to-b from-blush to-petal p-4">
          <div className="flex items-start justify-between gap-2"><p className="text-[15px] font-semibold">{lesson.title}</p><Badge status={status} /></div>
          {lesson.goal && <p>{lesson.goal}</p>}
          {facts.length > 0 && <p className="text-[12px] text-neutral-600">{facts.join(' · ')}</p>}
        </div>
        <Overview lesson={lesson} />
        {draft && <><h2>Bài viết của bạn</h2><p className="panel whitespace-pre-wrap select-text">{draft}</p></>}
        <button type="button" className="btn btn-soft w-full !py-2.5" onClick={() => open({ name: 'lesson', id })}>{STUDY[status]}</button>
      </div>
    </>
  )
}
