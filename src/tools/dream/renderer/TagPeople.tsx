/** Tags who is present in a part, so the artist uses the appearance already created. */
import { Plus, X } from 'lucide-react'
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
      {roles.filter((r) => tagged.includes(r.id)).map((role) => (
        <span key={role.id} className="chip chip-on flex items-center gap-1.5 !py-0.5 !pl-1">
          <Figure role={role} viewBox={role.art ? '-100 -200 200 200' : '-48 -200 96 100'} className="size-6 rounded-full bg-white" />
          {role.name}
          <button type="button" aria-label={`Bỏ ${role.name} khỏi phần này`} className="cursor-pointer" onClick={() => set(tagged.filter((id) => id !== role.id))}><X size={11} /></button>
        </span>
      ))}
      {/* The real checkbox sits transparent over the card, so the card stays compact like its neighbours. */}
      {rest.length > 0 && (
        <label className="chip relative flex items-center gap-1.5 border-dashed !text-[12px] focus-within:border-brand hover:text-brand">
          <Plus size={13} />Nhân vật
          <select className="absolute inset-0 cursor-pointer opacity-0" value="" aria-label="Gắn nhân vật" onChange={(e) => e.target.value && set([...tagged, e.target.value])}>
            <option value="">Gắn nhân vật…</option>
            {rest.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      )}
      {!settings.others.length && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => openTab('people')}>Tạo thêm nhân vật</button>}
    </div>
  )
}
