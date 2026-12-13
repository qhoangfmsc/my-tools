import { ArrowLeft, Check } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { fold } from '../../../../core/shared/text'
import { LOCATIONS, SITES, SOURCES, type LocationId, type SourceId } from '../../shared/posts'
import { LIMITS } from '../../shared/types'
import { PAGE } from '../components/ui'
import { useJobSearch } from '../store'
import { Browse } from './Browse'
import { MailAuth } from './MailAuth'

/** "React, Node.js" → ["React", "Node.js"], each once. */
const listOf = (text: string, limit: number) =>
  [...new Map(text.split(/[,;\n]/).map((x) => x.trim().slice(0, LIMITS.keyword)).filter(Boolean).map((x) => [fold(x), x])).values()].slice(0, limit)

function Field({ label, hint, value, onChange, placeholder }: { label: string; hint: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="block space-y-1">
      <b className="block">{label}</b>
      <input className="field w-full" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      <span className="block text-[11px] text-neutral-500">{hint}</span>
    </label>
  )
}

/** What the user is looking for, filled in once, and where the jobs come from. */
export function SetupForm() {
  const s = useJobSearch()
  const [positions, setPositions] = useState(s.search.keywords.join(', '))
  const [skills, setSkills] = useState(s.search.skills.join(', '))
  const [excluded, setExcluded] = useState(s.search.excluded.join(', '))
  const [places, setPlaces] = useState<LocationId[]>(s.search.places)
  const [salary, setSalary] = useState(s.search.minSalary ? String(s.search.minSalary) : '')
  const first = !s.search.keywords.length && !s.search.skills.length
  const ready = !!listOf(positions, 1).length || !!listOf(skills, 1).length
  const save = async () => {
    const saved = await s.updateSearch({
      keywords: listOf(positions, LIMITS.keywords), skills: listOf(skills, LIMITS.skills), excluded: listOf(excluded, LIMITS.excluded),
      places, minSalary: Math.min(1000, Math.max(0, Number(salary) || 0))
    })
    if (!saved) return
    s.set({ setup: false })
    void s.runSearch()
  }
  const togglePlace = (id: LocationId) => setPlaces(places.includes(id) ? places.filter((x) => x !== id) : [...places, id])
  const toggleSource = (id: SourceId) => {
    const { sources } = s.search
    void s.updateSearch({ sources: sources.includes(id) ? sources.filter((x) => x !== id) : [...sources, id] })
  }
  const count = (source: string) => s.posts.filter((p) => p.source === source).length
  const keyword = s.search.keywords[0] ?? s.search.skills[0]
  return (
    <div className={PAGE}>
      {!first && <button type="button" className="chip inline-flex items-center gap-1" onClick={() => s.set({ setup: false })}><ArrowLeft size={13} />Danh sách job</button>}
      <h1>Bạn muốn tìm việc gì?</h1>
      <div className="panel space-y-3">
        <Field label="Vị trí" placeholder="Frontend Developer, React Developer" value={positions} onChange={setPositions} hint="Tên công việc bạn muốn, cách nhau bằng dấu phẩy." />
        <Field label="Kỹ năng của bạn" placeholder="React, TypeScript, Node.js" value={skills} onChange={setSkills} hint="Dùng để tìm thêm job và tô màu job hợp với bạn." />
        <div className="space-y-1">
          <b className="block">Nơi làm việc</b>
          <div className="flex flex-wrap gap-1.5">
            {LOCATIONS.map((l) => (
              <button key={l.id} type="button" aria-pressed={places.includes(l.id)} className={`chip text-[12px] ${places.includes(l.id) ? 'chip-on' : ''}`} onClick={() => togglePlace(l.id)}>{l.label}</button>
            ))}
          </div>
          <span className="block text-[11px] text-neutral-500">Không chọn gì là mọi nơi.</span>
        </div>
        <Field label="Lương tối thiểu (triệu/tháng)" placeholder="Ví dụ 30, để trống nếu chưa cần" value={salary} onChange={(v) => setSalary(v.replace(/\D/g, ''))} hint="Job ghi lương thấp hơn sẽ không được tô màu." />
        <Field label="Không muốn thấy" placeholder="Intern, PHP" value={excluded} onChange={setExcluded} hint="Job có các từ này trong tên sẽ được ẩn." />
        <Action icon={Check} disabled={!ready} onClick={save}>Lưu và tìm job</Action>
      </div>

      <h2>Job lấy từ đâu</h2>
      <div className="panel text-[12px]">
        <b className="block">App tự tìm</b>
        {SOURCES.map((source) => (
          <label key={source.id} className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-4 accent-brand" checked={s.search.sources.includes(source.id)} onChange={() => toggleSource(source.id)} />
            <span className="mr-auto">{source.label}</span><span className="text-neutral-500">{count(source.id)} job</span>
          </label>
        ))}
        <b className="block pt-2">Lấy từ email trong Gmail</b>
        {SITES.map((site) => {
          const mail = s.mail.sites[site.id]
          return (
            <p key={site.id} className="flex justify-between gap-2">
              <span>{site.label}</span>
              <span className="text-neutral-500">{s.mail.address ? `${mail?.emails ?? 0} thư → ${mail?.jobs ?? 0} job đọc được` : 'chưa kết nối'} · đang có {count(site.id)}</span>
            </p>
          )
        })}
        <MailAuth />
        <label className="flex cursor-pointer items-center gap-2 pt-2">
          <input type="checkbox" className="switch" checked={s.search.daily} onChange={(e) => void s.updateSearch({ daily: e.target.checked })} />
          Tự cập nhật mỗi ngày một lần, từ 8h sáng (khi app đang chạy)
        </label>
        {keyword && (
          <details className="pt-1">
            <summary className="cursor-pointer text-neutral-500">Tự mở trang để lấy thêm (không bắt buộc)</summary>
            <div className="mt-2 space-y-2"><Browse keyword={keyword} /></div>
          </details>
        )}
      </div>
    </div>
  )
}
