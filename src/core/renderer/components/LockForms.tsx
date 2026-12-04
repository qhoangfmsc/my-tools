import { Lock } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { MIN_PASSWORD, SESSIONS, type LockOptions, type LockState, type Session } from '../../shared/lock'
import { core } from '../api'
import { errorText, useCore } from '../store'
import { Section } from './settings'

/** Form dùng chung: chạy việc, hiện lỗi ngay tại chỗ. */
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

function useNewPassword() {
  const [first, setFirst] = useState('')
  const [again, setAgain] = useState('')
  return {
    value: first,
    ready: first.length >= MIN_PASSWORD && first === again,
    clear: () => (setFirst(''), setAgain('')),
    fields: (
      <>
        <Password label={`Mật khẩu mới (từ ${MIN_PASSWORD} ký tự)`} value={first} onChange={setFirst} />
        <Password label="Nhập lại mật khẩu mới" value={again} onChange={setAgain} />
        {again && first !== again && <p className="text-amber-700">Hai ô chưa khớp</p>}
      </>
    )
  }
}

/** Đặt khoá cho một tool, hoặc đổi tùy chọn, bỏ khoá. */
export function ToolLockForm({ id, onDone }: { id: string; onDone: () => void }) {
  const lock = useCore((s) => s.lock)
  const current = lock.tools[id]
  const [session, setSession] = useState<Session>(current?.session ?? 5)
  const [password, setPassword] = useState('')
  const [removing, setRemoving] = useState(false)
  const created = useNewPassword()
  const first = !lock.hasPassword
  const options: LockOptions = { session }
  const run = async () => {
    const state = removing ? await core.lock.remove(id, password) : await core.lock.set(id, first ? created.value : password, options)
    onDone()
    return state
  }
  return (
    <Form run={run} className="w-full border-t border-black/5 pt-2">
      {(busy) => (
        <>
          {first ? created.fields : <Password label="Mật khẩu khoá tool" value={password} onChange={setPassword} autoFocus />}
          <label className="flex items-center gap-2"><span className="w-24 shrink-0 text-neutral-500">Hỏi lại sau</span>
            <select aria-label="Hỏi lại sau" className="field min-w-0 flex-1" value={session} onChange={(e) => setSession(Number(e.target.value) as Session)}>
              {SESSIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn" disabled={busy || (first ? !created.ready : !password)} onClick={() => setRemoving(false)}>{current ? 'Lưu' : 'Khoá tool này'}</button>
            {current && <button type="submit" className="btn btn-soft" disabled={busy || !password} onClick={() => setRemoving(true)}>Bỏ khoá</button>}
            <button type="button" className="cursor-pointer px-2 text-neutral-500" onClick={onDone}>Huỷ</button>
          </div>
        </>
      )}
    </Form>
  )
}

/** Quên mật khẩu: đặt mật khẩu mới sau khi macOS xác minh chủ máy. */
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

export function PasswordSection() {
  const [current, setCurrent] = useState('')
  const [forgot, setForgot] = useState(false)
  const [saved, setSaved] = useState(false)
  const created = useNewPassword()
  const lock = useCore((s) => s.lock)
  const report = useCore((s) => s.report)
  if (!lock.hasPassword) return null
  const change = async () => {
    setSaved(false)
    const state = await core.lock.change(current, created.value)
    setCurrent('')
    created.clear()
    setSaved(true)
    return state
  }
  return (
    <Section title="Mật khẩu khoá tool">
      {forgot ? <ResetForm onDone={() => setForgot(false)} /> : (
        <Form run={change}>
          {(busy) => (
            <>
              <Password label="Mật khẩu hiện tại" value={current} onChange={setCurrent} />
              {created.fields}
              {saved && <p className="text-brand">Đã đổi mật khẩu</p>}
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" className="btn" disabled={busy || !current || !created.ready}>Đổi mật khẩu</button>
                <button type="button" className="btn btn-soft" onClick={() => core.lock.lockNow(null).then((state) => useCore.setState({ lock: state }), report)}>Khoá tất cả ngay</button>
                <button type="button" className="ml-auto cursor-pointer text-brand" onClick={() => setForgot(true)}>Quên mật khẩu?</button>
              </div>
            </>
          )}
        </Form>
      )}
    </Section>
  )
}

/** Màn che khi tool đang khoá. */
export function LockScreen({ id, name }: { id: string; name: string }) {
  const [password, setPassword] = useState('')
  const [forgot, setForgot] = useState(false)
  const run = async () => {
    const state = await core.lock.unlock(id, password)
    useCore.setState({ lock: state })
    // Lần đầu trong lần chạy này thì giờ mới khởi động tool.
    await useCore.getState().openTool(id)
    return state
  }
  return (
    <div className="sheet scroll mx-auto flex w-full max-w-[920px] flex-col items-center justify-center text-center text-xs">
      <div className="w-full max-w-[300px] space-y-3">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-petal text-brand"><Lock size={24} /></span>
        <h2 className="text-[15px] font-semibold">{name} đang khoá</h2>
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
    </div>
  )
}
