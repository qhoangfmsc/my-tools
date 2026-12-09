import { ChevronDown, RotateCw } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Diagnostic, ShortcutStatus } from '../../shared/types'
import { core } from '../api'
import { reportError } from '../store'
import { IconButton } from './ui/IconButton'

const BADGE = { ready: ['Sẵn sàng', 'text-brand'], missing: ['Thiếu', 'text-rose-600'], setup: ['Cần thiết lập', 'text-amber-600'] }

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-neutral-500">{label}</span>{children}</label>
}

export function Section({ title, badge, open, children }: { title: string; badge?: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details className="group rounded-[20px] bg-petal px-3 py-2.5" open={open}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-medium">
        {title}
        <span className="ml-auto text-[11px]">{badge}</span>
        <ChevronDown size={14} className="text-neutral-400 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-2 pt-3">{children}</div>
    </details>
  )
}

/** Save only when leaving the field, so the hotkey is not re-registered on every keystroke. */
export function ShortcutField({ label, saved, save }: { label: string; saved: string; save: (value: string) => Promise<string> }) {
  const [value, setValue] = useState(saved)
  useEffect(() => setValue(saved), [saved])
  return (
    <Field label={label}>
      <input className="field w-full" value={value} onChange={(e) => setValue(e.target.value)}
        // If saving fails the field returns to the value in use.
        onBlur={() => value !== saved && save(value).then(setValue)} />
    </Field>
  )
}

/** Shortcuts of one group; when changed changes the value, ask for the registration state again. */
export function ShortcutSection({ group, changed, children }: { group: string; changed: unknown; children: ReactNode }) {
  const [status, setStatus] = useState<ShortcutStatus[]>([])
  useEffect(() => void core.settings.shortcuts().then(setStatus).catch(reportError), [changed])
  const failed = status.filter((s) => s.group === group && !s.ok)
  return (
    <Section title="Phím tắt" badge={failed.length > 0 && <span className="text-rose-600">{failed.length} lỗi</span>}>
      {children}
      {failed.map((s) => <p key={s.action} className="text-rose-600">Không đăng ký được {s.accelerator} (sai cú pháp, trùng, hoặc app khác đang dùng).</p>)}
    </Section>
  )
}

export function DiagnosticsSection({ run }: { run: () => Promise<Diagnostic[]> }) {
  const [checks, setChecks] = useState<Diagnostic[] | null>(null)
  const diagnose = () => {
    setChecks(null)
    run().then(setChecks).catch(reportError)
  }
  useEffect(diagnose, [])
  const problems = checks?.filter((c) => c.status !== 'ready')
  return (
    <Section title="Tình trạng hệ thống"
      badge={!problems ? <span className="text-neutral-500">Đang kiểm tra…</span>
        : problems.length ? <span className="text-amber-600">{problems.length} mục cần xử lý</span>
        : <span className="text-brand">Ổn cả</span>}>
      <div className="flex justify-end">
        <IconButton icon={RotateCw} size={14} className="ib-mini" align="right" tip={{ title: 'Kiểm tra lại' }} onClick={diagnose} />
      </div>
      {checks?.map((c) => (
        <div key={c.name} className="rounded-2xl bg-white px-3 py-2">
          <div className="flex justify-between"><span>{c.name}</span><span className={BADGE[c.status][1]}>{BADGE[c.status][0]}</span></div>
          <p className="break-all text-neutral-500 select-text">{c.detail}</p>
          {c.fix && <p className="text-amber-700 select-text">{c.fix}</p>}
        </div>
      ))}
    </Section>
  )
}
