import { useInterview } from '../store'
import { AnalysisInput } from './AnalysisInput'
import { AnalysisResult } from './AnalysisResult'

export function AnalysisTab() {
  const job = useInterview((s) => s.jobs.find((j) => j.id === s.jobId))
  return job ? <AnalysisResult key={job.id} job={job} /> : <AnalysisInput />
}
