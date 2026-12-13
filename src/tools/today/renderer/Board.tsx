/** The day's notice as a game shows it: tabs down the left side, what they hold on the right. */
import { Briefcase, Cpu, Flame, Lock, ShieldAlert, Sparkles, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import changelog from '../../../../CHANGELOG.md?raw'
import { useCore } from '../../../core/renderer/store'
import type { BriefSection } from '../../../core/shared/brief'
import type { HiddenSource } from '../../../core/shared/sounds'
import { TOPICS, type Article, type TopicId } from '../shared/types'
import { useToday } from './store'

const TOPIC_ICONS: Record<TopicId, LucideIcon> = { hot: Flame, tech: Cpu, security: ShieldAlert }
const APP_TAB = 'app'
/** The newest lines of the list of changes built into this version. */
const CHANGES = changelog.split('\n').filter((line) => line.startsWith('- ')).slice(0, 8).map((line) => line.slice(2))
/** While the notice is up, new jobs and news come in by themselves, and a source that was down is tried again. */
const REFRESH_MS = 10_000

const when = (iso: string) => new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function Row({ title, detail, label, isNew, url }: { title: string; detail: string; label: string; isNew?: boolean; url?: string }) {
  return (
    <li>
      <button type="button" className="today-row" disabled={!url} title={url ? 'Mở trên trình duyệt' : undefined} onClick={() => window.open(url, '_blank')}>
        <span className="flex items-center gap-1.5 text-[10px] text-neutral-400">
          {isNew && <span className="today-new">MỚI</span>}
          <span className="truncate">{label}</span>
        </span>
        <span className="block font-semibold">{title}</span>
        {detail && <span className="line-clamp-2 block text-[11px] text-neutral-500">{detail}</span>}
      </button>
    </li>
  )
}

function Jobs({ section, close }: { section: BriefSection; close?: () => void }) {
  const open = () => {
    close?.()
    void useCore.getState().openTool(section.id)
  }
  return (
    <>
      <p className="font-semibold">{section.items.length ? `Hôm nay có ${section.items.length} mục mới so với hôm qua` : 'Hôm nay chưa có gì mới'}</p>
      {section.note && <p className="text-[11px] text-neutral-500">{section.note}</p>}
      <ul className="space-y-1.5">
        {section.items.map((item) => <Row key={item.id} title={item.title} detail={item.detail} label={item.tag} url={item.url} isNew />)}
      </ul>
      <button type="button" className="btn btn-soft" onClick={open}>Mở {section.title}</button>
    </>
  )
}

function Locked({ source, close }: { source: HiddenSource; close?: () => void }) {
  if (source.failed) return <p className="text-neutral-500">Chưa đọc được tin của {source.name}. Our World đang tự thử lại.</p>
  return (
    <div className="space-y-2">
      <p className="text-neutral-500">{source.name} đang khoá nên tin của app này được giấu.</p>
      <button type="button" className="btn btn-soft" onClick={() => (close?.(), void useCore.getState().openTool(source.id))}>Mở khoá</button>
    </div>
  )
}

function Articles({ articles, failed, loading }: { articles: Article[]; failed: string[]; loading: boolean }) {
  return (
    <>
      {failed.length > 0 && <p className="text-[11px] text-rose-600">Chưa đọc được: {failed.join(', ')}. Our World đang tự thử lại; nếu lâu vẫn vậy thì kiểm tra mạng.</p>}
      {!articles.length && <p className="text-neutral-500">{loading ? 'Đang lấy tin…' : 'Chưa có tin. Có mạng là Our World tự lấy.'}</p>}
      <ul className="space-y-1.5">
        {articles.map((a) => <Row key={a.url} title={a.title} detail={a.summary} label={`${a.source} · ${when(a.at)}`} url={a.url} isNew={a.isNew} />)}
      </ul>
    </>
  )
}

/** `close` is given when the board is a popup, so leaving for another app puts it away. */
export function Board({ close }: { close?: () => void }) {
  const { news, brief, loading, tab } = useToday()
  useEffect(() => {
    const timer = setInterval(() => void useToday.getState().load(), REFRESH_MS)
    return () => clearInterval(timer)
  }, [])
  const sections = brief?.sections ?? []
  const hidden = brief?.hidden ?? []
  const tabs = [
    ...sections.map((s) => ({ id: s.id, label: s.title, icon: Briefcase, count: s.items.length })),
    ...hidden.map((s) => ({ id: s.id, label: s.name, icon: Lock, count: 0 })),
    ...TOPICS.map((t) => ({ ...t, icon: TOPIC_ICONS[t.id], count: news?.articles.filter((a) => a.topic === t.id && a.isNew).length ?? 0 })),
    { id: APP_TAB, label: 'Trong app', icon: Sparkles, count: 0 }
  ]
  const current = tabs.find((t) => t.id === tab)?.id ?? tabs[0]!.id
  const section = sections.find((s) => s.id === current)
  const locked = hidden.find((s) => s.id === current)
  return (
    <div className="flex h-full min-h-0 gap-2 text-[13px]">
      <nav aria-label="Mục tin" className="today-tabs scroll">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button key={id} type="button" aria-pressed={current === id} className="today-tab" onClick={() => useToday.setState({ tab: id })}>
            <Icon size={18} />
            <span>{label}</span>
            {count > 0 && <b className="today-count">{count}</b>}
          </button>
        ))}
      </nav>
      <div key={current} className="today-pane scroll">
        {section ? <Jobs section={section} close={close} />
          : locked ? <Locked source={locked} close={close} />
          : current === APP_TAB ? (
            <>
              <p className="font-semibold">Mới trong Our World</p>
              <ul className="list-disc space-y-1 pl-4">{CHANGES.map((line) => <li key={line}>{line}</li>)}</ul>
            </>
          ) : <Articles articles={news?.articles.filter((a) => a.topic === current) ?? []} failed={news?.failed ?? []} loading={loading} />}
      </div>
    </div>
  )
}
