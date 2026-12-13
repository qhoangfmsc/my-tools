import { Briefcase, GraduationCap, NotebookPen, ScanSearch, Search } from 'lucide-react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { AnalysisTab } from './features/AnalysisTab'
import { ApplicationsTab } from './features/ApplicationsTab'
import { FindTab } from './features/FindTab'
import { NotesTab } from './features/NotesTab'
import { PracticeTab } from './features/PracticeTab'
import { useJobSearch, type View } from './store'

const TABS: (HeaderTab & { id: View })[] = [
  { id: 'find', label: 'Tìm việc', hint: 'Job mới từ các trang tuyển dụng', icon: Search },
  { id: 'analysis', label: 'Phân tích', hint: 'CV so với JD', icon: ScanSearch },
  { id: 'applications', label: 'Ứng tuyển', hint: 'Job đang theo, đơn đã nộp, kết quả', icon: Briefcase },
  { id: 'practice', label: 'Ôn tập', hint: 'Câu hỏi kèm đáp án theo chủ đề và level', icon: GraduationCap },
  { id: 'notes', label: 'Ghi chép', hint: 'Kinh nghiệm sau phỏng vấn', icon: NotebookPen }
]
const VIEWS = { find: FindTab, analysis: AnalysisTab, applications: ApplicationsTab, practice: PracticeTab, notes: NotesTab }

export function Screen() {
  const view = useJobSearch((s) => s.view)
  const set = useJobSearch((s) => s.set)
  const Current = VIEWS[view]
  return (
    <>
      <AppHeader tabs={TABS} current={view} onSelect={(id) => set({ view: id as View, postId: null })} />
      <div className="relative flex min-h-0 flex-1 flex-col"><Current /></div>
    </>
  )
}
