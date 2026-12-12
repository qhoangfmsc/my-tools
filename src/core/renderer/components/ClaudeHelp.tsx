import { FolderSearch, LoaderCircle, LogIn, X } from 'lucide-react'
import { useState } from 'react'
import { CLAUDE_LOGGED_OUT, CLAUDE_MISSING, type ClaudeNeed } from '../../shared/claude-recovery'
import { core } from '../api'
import { useCore } from '../store'

const TEXT: Record<ClaudeNeed, string> = { locate: CLAUDE_MISSING, login: CLAUDE_LOGGED_OUT }

/**
 * Shown while work that needs the Claude CLI is waiting because the CLI was not found (even after rescanning) or the account
 * signed out. The button fixes it and the waiting work then runs again by itself.
 */
export function ClaudeHelp({ need }: { need: ClaudeNeed }) {
  const report = useCore((s) => s.report)
  const [busy, setBusy] = useState(false)
  const act = () => {
    setBusy(true)
    ;(need === 'locate' ? core.claude.locate() : core.claude.login()).catch(report).finally(() => setBusy(false))
  }
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950 shadow-xl">
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-wrap select-text">{TEXT[need]}</p>
        <button type="button" disabled={busy} onClick={act}
          className="mt-2 flex cursor-pointer items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 font-semibold text-white disabled:cursor-default disabled:opacity-60">
          {busy ? <LoaderCircle size={13} className="animate-spin" /> : need === 'locate' ? <FolderSearch size={13} /> : <LogIn size={13} />}
          {need === 'locate' ? 'Chọn vị trí' : busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </div>
      <button type="button" aria-label="Bỏ qua" className="cursor-pointer text-amber-400 hover:text-amber-700" onClick={() => void core.claude.dismiss().catch(report)}><X size={14} /></button>
    </div>
  )
}
