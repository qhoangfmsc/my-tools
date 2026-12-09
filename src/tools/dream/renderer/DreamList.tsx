import { MoonStar } from 'lucide-react'
import { ListItem, ListPanel } from '../../../core/renderer/components/ui/List'
import { ClaudeUsage } from '../../../core/renderer/components/ui/ClaudeUsage'
import { fold } from '../../../core/shared/text'
import { api } from './api'
import { Cover } from './Cover'
import { useDream } from './store'

export function DreamList() {
  const { dreams, dreamId, query, usageVersion, setQuery, select, create, remove, change } = useDream()
  const q = fold(query.trim())
  const found = dreams.filter((d) => !q || fold(`${d.title}\n${d.note ?? ''}\n${d.parts.map((p) => p.text).join('\n')}`).includes(q))
  const shown = [...found.filter((d) => d.pinned), ...found.filter((d) => !d.pinned)]
  return (
    <>
      <ListPanel title="Giấc mơ" total={dreams.length} shown={shown.length}
        create={{ tip: { title: 'Giấc mơ mới', hint: 'Ghi lại ngay khi còn nhớ' }, onClick: () => void create() }}
        search={{ label: 'Tìm giấc mơ', placeholder: 'Tìm theo tên, mô tả, lời kể', value: query, onChange: setQuery }}
        empty={{ icon: MoonStar, text: <>Chưa có giấc mơ nào.<br />Bấm dấu + để ghi lại.</> }}>
        {shown.map((d) => (
          <ListItem key={d.id} title={d.title} preview={(d.note || d.parts[0]?.text)?.slice(0, 100) || 'Chưa kể gì'} date={d.createdAt} active={d.id === dreamId} thumb={<Cover id={d.cover} />}
            onOpen={() => select(d.id)} pin={{ pinned: d.pinned, onToggle: () => void change(() => api.dreams.pin(d.id, !d.pinned)) }}
            onRename={(title) => void change(() => api.dreams.rename(d.id, title))} remove={{ label: 'Xóa giấc mơ', onConfirm: () => void remove(d.id) }} />
        ))}
      </ListPanel>
      <div className="card mt-2 shrink-0 p-3"><ClaudeUsage load={api.usage} version={usageVersion} /></div>
    </>
  )
}
