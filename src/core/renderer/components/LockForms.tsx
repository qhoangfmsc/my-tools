import { Lock } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { APP_LOCK, MIN_PASSWORD, SESSIONS, type LockOptions, type LockState, type Session } from '../../shared/lock'
import { core } from '../api'
import { errorText, useCore } from '../store'
import { Popup } from './ui/Popup'

/** Shared form: runs the action and shows errors right in place. */
function Form({ children, run, className = '' }: { children: (busy: boolean) => ReactNode; run: () => Promise<LockState>; className?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      useCore.setState({ lock: await run() })
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className={`space-y-2 ${className}`} onSubmit={submit}>
      {children(busy)}
      {error && <p role="alert" className="text-rose-600">{error}</p>}
    </form>
  )
}

function Password({ label, value, onChange, autoFocus }: { label: string; value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return <input type="password" aria-label={label} placeholder={label} autoComplete="off" autoFocus={autoFocus} className="field w-full" value={value} onChange={(e) => onChange(e.target.value)} />
}

function useNewPassword(autoFocus?: boolean) {
  const [first, setFirst] = useState('')
  const [again, setAgain] = useState('')
  return {
    value: first,
    ready: first.length >= MIN_PASSWORD && first === again,
    clear: () => (setFirst(''), setAgain('')),
    fields: (
      <>
        <Password label={`Mật khẩu mới (từ ${MIN_PASSWORD} ký tự)`} value={first} onChange={setFirst} autoFocus={autoFocus} />
        <Password label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} />
        {again && first !== again && <p className="text-amber-700">Hai ô chưa khớp</p>}
      </>
    )
  }
}

/** A popup that sets the lock of a tool or of the whole app, changes its session, or removes it. */
export function LockPopup({ id, onClose }: { id: string; onClose: () => void }) {
  const app = id === APP_LOCK
  const name = app ? 'Our World' : rendererTools.find((t) => t.info.id === id)?.info.name ?? id
  const lock = useCore((s) => s.lock)
  const current = lock.tools[id]
  const [session, setSession] = useState<Session>(current?.session ?? 5)
  const [password, setPassword] = useState('')
  const [removing, setRemoving] = useState(false)
  const created = useNewPassword(true)
  const first = !lock.hasPassword
  // The app always locks with the screen, so "until the app quits" would promise something it does not do.
  const sessions = app ? SESSIONS.filter((s) => s.value >= 0) : SESSIONS
  const run = async () => {
    const options: LockOptions = { session }
    const state = removing ? await core.lock.remove(id, password) : await core.lock.set(id, first ? created.value : password, options)
    onClose()
    return state
  }
  return (
    <Popup title={`Khoá ${name}`} width="max-w-[340px]" onClose={onClose}>
      <Form run={run}>
        {(busy) => (
          <>
            {app && <p className="text-neutral-500">Mở app phải nhập mật khẩu. Máy ngủ hoặc khoá màn hình là khoá ngay.</p>}
            {first ? created.fields : <Password label="Mật khẩu khoá app" value={password} onChange={setPassword} autoFocus />}
            <label className="flex items-center gap-2"><span className="w-32 shrink-0 text-neutral-500">Tự khoá khi không dùng</span>
              <select aria-label="Tự khoá khi không dùng" className="field min-w-0 flex-1" value={session} onChange={(e) => setSession(Number(e.target.value) as Session)}>
                {sessions.map((s) => <option key={s.value} value={s.value}>{app && s.value === 0 ? 'Vừa ẩn app' : s.label}</option>)}
              </select>
            </label>
            <p className="text-[11px] text-neutral-500">Còn đang bấm, gõ, cuộn, xem video hay app đang chạy việc thì không khoá.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="mr-auto cursor-pointer px-2 text-neutral-500" onClick={onClose}>Huỷ</button>
              {current && <button type="submit" className="btn btn-soft" disabled={busy || !password} onClick={() => setRemoving(true)}>Bỏ khoá</button>}
              <button type="submit" className="btn" disabled={busy || (first ? !created.ready : !password)} onClick={() => setRemoving(false)}>{current ? 'Lưu' : 'Khoá'}</button>
            </div>
          </>
        )}
      </Form>
    </Popup>
  )
}

/** Forgot password: set a new password after macOS verifies the machine's owner. */
function ResetForm({ onDone }: { onDone: () => void }) {
  const created = useNewPassword()
  return (
    <Form run={async () => { const state = await core.lock.reset(created.value); onDone(); return state }}>
      {(busy) => (
        <>
          {created.fields}
          <p className="text-neutral-500">macOS sẽ hỏi Touch ID hoặc mật khẩu máy để chắc chắn là bạn.</p>
          <div className="flex justify-center gap-2">
            <button type="submit" className="btn" disabled={busy || !created.ready}>Xác minh và đặt lại</button>
            <button type="button" className="cursor-pointer px-2 text-neutral-500" onClick={onDone}>Huỷ</button>
          </div>
        </>
      )}
    </Form>
  )
}

/**
 * Asks for the password of a locked tool, or of the whole app, in a popup. Without `onClose` there is no way around it.
 */
export function UnlockPopup({ id, onClose }: { id: string; onClose?: () => void }) {
  const name = id === APP_LOCK ? 'Our World' : rendererTools.find((t) => t.info.id === id)?.info.name ?? id
  const [password, setPassword] = useState('')
  const [forgot, setForgot] = useState(false)
  const run = async () => {
    const state = await core.lock.unlock(id, password)
    useCore.setState({ lock: state, unlocking: null })
    // First time in this run, so what was behind the lock starts now.
    if (id === APP_LOCK) await useCore.getState().restorePanel()
    else await useCore.getState().openTool(id)
    return state
  }
  return (
    <Popup title={`${name} đang khoá`} width="max-w-[320px]" onClose={onClose}>
      <div className="space-y-3 text-center text-xs">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-petal text-brand"><Lock size={22} /></span>
        {forgot ? <ResetForm onDone={() => setForgot(false)} /> : (
          <>
            <Form run={run}>
              {(busy) => (
                <>
                  <Password label="Mật khẩu" value={password} onChange={setPassword} autoFocus />
                  <button type="submit" className="btn w-full justify-center py-2" disabled={busy || !password}>Mở khoá</button>
                </>
              )}
            </Form>
            <button type="button" className="cursor-pointer text-brand" onClick={() => setForgot(true)}>Quên mật khẩu?</button>
          </>
        )}
      </div>
    </Popup>
  )
}
