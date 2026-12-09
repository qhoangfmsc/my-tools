/** Gắn thẻ ai có mặt trong một phần, để người vẽ dùng đúng ngoại hình đã tạo. */
import { X } from 'lucide-react'
import { library, taggedIn } from '../shared/story'
import type { Part } from '../shared/types'
import { api } from './api'
import { Figure } from './People'
import { useDream } from './store'

export function TagPeople({ dreamId, part }: { dreamId: string; part: Part }) {
  const { settings, change, openTab } = useDream()
  const roles = library(settings)
  const tagged = taggedIn(part, roles)
  const rest = roles.filter((r) => !tagged.includes(r.id))
  const set = (who: string[]) => void change(() => api.parts.setWho(dreamId, part.id, who))
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
      <span className="text-neutral-500">Có mặt:</span>
      {roles.filter((r) => tagged.includes(r.id)).map((role) => (
        <span key={role.id} className="chip chip-on flex items-center gap-1.5 !py-0.5 !pl-1">
          <Figure look={role.look} viewBox="-48 -200 96 100" className="size-6 rounded-full bg-white" />
          {role.name}
          <button type="button" aria-label={`Bỏ ${role.name} khỏi phần này`} className="cursor-pointer" onClick={() => set(tagged.filter((id) => id !== role.id))}><X size={11} /></button>
        </span>
      ))}
      {rest.length > 0 && (
        <select className="field !py-1" value="" aria-label="Gắn nhân vật" onChange={(e) => e.target.value && set([...tagged, e.target.value])}>
          <option value="">+ Gắn nhân vật…</option>
          {rest.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      )}
      {!settings.others.length && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => openTab('people')}>Tạo thêm nhân vật</button>}
    </div>
  )
}
