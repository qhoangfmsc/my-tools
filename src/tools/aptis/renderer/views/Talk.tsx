/** Talk with Globe: Globe asks in a machine voice, I answer by voice or typing, AI replies and corrects mistakes. */
import { LoaderCircle, Send, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { errorText } from '../../../../core/renderer/store'
import type { ChatReply, Turn } from '../../shared/api'
import { UNITS } from '../../shared/content'
import { api } from '../api'
import { GlobeFace } from '../components/GlobeFace'
import { Back, PAGE, Reveal, Say } from '../components/ui'
import { MicButton } from '../components/Voice'
import { speak, stopSpeaking } from '../speech'
import { useAptis, type Topic } from '../store'

const FREE: Topic = { title: 'Chuyện hằng ngày', hints: ['How are you today?', 'What did you do today?', 'What are you going to do tonight?'] }

export function Talk({ topic }: { topic: Topic | null }) {
  const open = useAptis((s) => s.open)
  if (topic) return <Chat key={topic.title} topic={topic} />
  return (
    <div className={PAGE}>
      <Back onClick={() => open(null)}>Nói chuyện với Globe</Back>
      <p className="text-neutral-500">Chọn chủ đề. Bí thì cứ nói tiếng Việt, Globe sẽ gợi ý câu tiếng Anh.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-1.5">
        {[{ emoji: '💬', topic: FREE }, ...UNITS.map((u) => ({ emoji: u.unit!.emoji, topic: { title: u.title, hints: u.unit!.talk.map((t) => t[0]) } }))].map((item) => (
          <button key={item.topic.title} type="button" onClick={() => open({ name: 'talk', topic: item.topic })} className="flex cursor-pointer items-center gap-2.5 rounded-[18px] bg-petal p-3 text-left hover:bg-blush">
            <span className="text-[22px]">{item.emoji}</span><span className="font-semibold">{item.topic.title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

type Message = Turn & { vi?: string; correction?: ChatReply['correction'] }

function Chat({ topic }: { topic: Topic }) {
  const { open, act } = useAptis()
  const [conversation] = useState(() => crypto.randomUUID())
  const [messages, setMessages] = useState<Message[]>([])
  const [mood, setMood] = useState<ChatReply['mood']>('happy')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const alive = useRef(true)
  const checkedIn = useRef(false)
  const end = useRef<HTMLDivElement>(null)

  const ask = async (history: Message[]) => {
    setBusy(true)
    setError('')
    try {
      const answer = await api.ai.chat({ conversation, topic: topic.title, hints: topic.hints, turns: history.map(({ who, text }) => ({ who, text: text.slice(0, 1000) })).slice(-30) })
      if (!alive.current) return
      const last = history.length - 1
      setMessages([
        // The correction is attached to the very sentence I just said.
        ...history.map((m, i) => (i === last && m.who === 'me' ? { ...m, correction: answer.correction } : m)),
        { who: 'globe', text: answer.reply, vi: answer.vi }
      ])
      setMood(answer.mood)
      speak(answer.reply)
      // Speaking a few turns counts as one practice session.
      if (!checkedIn.current && history.filter((m) => m.who === 'me').length >= 3) {
        checkedIn.current = true
        void act({ type: 'finish', kind: 'talk', label: `Nói với Globe · ${topic.title}`, correct: 0, total: 0 })
      }
    } catch (e) {
      if (alive.current) setError(errorText(e))
    } finally {
      if (alive.current) setBusy(false)
    }
  }
  useEffect(() => {
    alive.current = true
    void ask([])
    return () => {
      alive.current = false
      stopSpeaking()
    }
  }, [])
  // Returns nothing: newer Chromium has scrollIntoView return a Promise, React would take it for a cleanup function and crash.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages, busy])

  const say = (value: string) => {
    const clean = value.trim()
    if (!clean || busy) return
    const history: Message[] = [...messages, { who: 'me', text: clean }]
    setMessages(history)
    setText('')
    void ask(history)
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-[820px] items-center justify-between gap-2">
        <Back onClick={() => open({ name: 'talk', topic: null })}>{topic.title}</Back>
        <GlobeFace mood={busy ? 'wink' : mood} className="w-[150px]" />
      </div>
      <div className={`${PAGE} flex-1`}>
        {messages.map((m, i) => m.who === 'globe'
          ? (
            <div key={i} className="mr-8 space-y-1 rounded-2xl rounded-bl-sm bg-petal p-3">
              <p className="text-[14px] select-text">{m.text}</p>
              <div className="flex flex-wrap items-center gap-2"><Say text={m.text} slow />{m.vi && <Reveal label="Nghĩa"><span className="text-[12px] text-neutral-500">{m.vi}</span></Reveal>}</div>
            </div>
          )
          : (
            <div key={i} className="ml-8 space-y-1">
              <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-[14px] text-white select-text">{m.text}</p>
              {m.correction && (
                <div className="ml-auto w-fit rounded-2xl bg-amber-50 p-2 text-[12px] text-amber-900 select-text">
                  <p>Nên nói: <b>{m.correction.better}</b><button type="button" aria-label="Nghe" className="ml-1 cursor-pointer align-middle" onClick={() => speak(m.correction!.better)}><Volume2 size={13} /></button></p>
                  <p>{m.correction.why}</p>
                </div>
              )}
            </div>
          ))}
        {busy && <p className="flex items-center gap-2 text-neutral-500"><LoaderCircle size={13} className="animate-spin" />Globe đang nghĩ…</p>}
        {error && (
          <p className="rounded-2xl bg-rose-50 p-2.5 text-rose-700">{error} <button type="button" className="chip" onClick={() => void ask(messages)}>Thử lại</button></p>
        )}
        <div ref={end} />
      </div>
      <div className="mx-auto flex w-full max-w-[820px] items-center gap-2 pt-2">
        <MicButton max={45} label="Nói" disabled={busy} onResult={(r) => (r.text ? say(r.text) : setError('Máy không nghe thấy gì, thử nói to hơn nhé.'))} />
        <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => (e.preventDefault(), say(text))}>
          <input aria-label="Câu trả lời của bạn" className="field min-w-0 flex-1" maxLength={1000} spellCheck={false} placeholder="…hoặc gõ tiếng Anh" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" aria-label="Gửi" className="btn" disabled={busy || !text.trim()}><Send size={14} /></button>
        </form>
      </div>
    </>
  )
}
