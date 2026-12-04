import { GraduationCap, NotebookPen, ScanSearch } from 'lucide-react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { AnalysisTab } from './features/AnalysisTab'
import { NotesTab } from './features/NotesTab'
import { PracticeTab } from './features/PracticeTab'
import { useInterview, type View } from './store'

const TABS: (HeaderTab & { id: View })[] = [
  { id: 'analysis', label: 'Phân tích', hint: 'CV so với JD', icon: ScanSearch },
  { id: 'practice', label: 'Ôn tập', hint: 'Câu hỏi kèm đáp án theo chủ đề và level', icon: GraduationCap },
  { id: 'notes', label: 'Ghi chép', hint: 'Kinh nghiệm sau phỏng vấn', icon: NotebookPen }
]
const VIEWS = { analysis: AnalysisTab, practice: PracticeTab, notes: NotesTab }

export function Screen() {
  const view = useInterview((s) => s.view)
  const set = useInterview((s) => s.set)
  const Current = VIEWS[view]
  return (
    <>
      <AppHeader tabs={TABS} current={view} onSelect={(id) => set({ view: id as View })} />
      <div className="flex min-h-0 flex-1 flex-col"><Current /></div>
    </>
  )
}
