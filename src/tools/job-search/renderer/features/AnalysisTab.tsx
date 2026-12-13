import { useJobSearch } from '../store'
import { AnalysisInput } from './AnalysisInput'
import { AnalysisResult } from './AnalysisResult'

export function AnalysisTab() {
  const job = useJobSearch((s) => s.reports.find((r) => r.id === s.reportId))
  return job ? <AnalysisResult key={job.id} job={job} /> : <AnalysisInput />
}
