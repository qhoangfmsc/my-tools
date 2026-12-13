/** The jobs that came in today, for the daily notice. */
import type { BriefProvider } from '../../../core/main/tools/types'
import { dateKey } from '../../../core/shared/date'
import { sourceLabel } from '../shared/posts'
import type { SearchSettings } from '../shared/types'
import { foundToday, searchSettings } from './finder'
import { mailState } from './mail'

function searchNote({ keywords, skills, sources, daily, lastRunAt }: SearchSettings, mail: boolean, now: Date): string {
  if (!mail && !((keywords.length || skills.length) && sources.length)) return 'Chưa có tiêu chí tìm: mở Tìm việc và điền vị trí bạn muốn.'
  const notes: string[] = []
  if (!daily) notes.push('Tìm hằng ngày đang tắt, bật lại trong Tìm việc.')
  else if (!lastRunAt || dateKey(new Date(lastRunAt)) !== dateKey(now)) notes.push('Chưa tìm xong lượt hôm nay (chạy từ 8 giờ sáng), job mới sẽ tự hiện ở đây.')
  if (!mail) notes.push('ITviec, TopCV, LinkedIn chỉ tự có tin khi kết nối Gmail nhận thư báo việc.')
  return notes.join(' ')
}

export const jobBrief: BriefProvider = {
  async today(now) {
    const jobs = await foundToday(now)
    return {
      title: 'Việc làm',
      items: jobs.map((job) => ({
        id: job.id, title: job.title, url: job.url, tag: sourceLabel(job.source),
        detail: [job.company, job.location, job.salary].filter(Boolean).join(' · ')
      })),
      note: searchNote(await searchSettings.load(), !!(await mailState()).address, now)
    }
  }
}
