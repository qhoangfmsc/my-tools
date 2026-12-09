import { Check, Copy, FileAudio, Languages, Mic, Pencil, RotateCw, Trash2, UserRound, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { modelLabel } from '../../../../../core/shared/models'
import { parseReply } from '../../../shared/reply'
import type { AudioSource, Message, Segment } from '../../../shared/types'
import { ToolMark } from '../../components/ToolMark'
import { MessageFooter } from './MessageFooter'
import { SessionSetup } from '../sessions/SessionSetup'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { api } from '../../api'
import { useVoice } from '../../store'

/*
 * Layout like a messaging app: on the left the content heard, from any source;
 * on the right the suggested reply and the text the user typed.
 */
const SOURCES = {
  System: ['Âm thanh máy', Volume2],
  Microphone: ['Micro', Mic],
  File: ['File', FileAudio]
} as const

function SourceAvatar({ source, hidden }: { source: AudioSource; hidden?: boolean }) {
  const Icon = SOURCES[source][1]
  return <span className={`avatar bg-neutral-200 text-neutral-600 ${hidden ? 'invisible' : ''}`}><Icon size={15} /></span>
}

function MyAvatar({ hidden }: { hidden?: boolean }) {
  return <span className={`avatar bg-brand text-white ${hidden ? 'invisible' : ''}`}><UserRound size={15} /></span>
}

/** A small-text Vietnamese line right under the sentence. */
function Subtitle({ children }: { children: string }) {
  return <p className="mt-1.5 border-t border-black/[0.07] pt-1.5 text-[12px] leading-snug text-neutral-500 select-text">{children}</p>
}

function CopyButton({ text }: { text: string }) {
  const report = useVoice((s) => s.report)
  const [done, setDone] = useState(false)
  return (
    <IconButton icon={done ? Check : Copy} size={13} className="ib-flat" align="right" tip={{ title: done ? 'Đã chép' : 'Sao chép' }}
      onClick={() => navigator.clipboard.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 1500))).catch(report)} />
  )
}

function Line({ segment, first }: { segment: Segment; first: boolean }) {
  const report = useVoice((s) => s.report)
  const failed = useVoice((s) => s.untranslated.includes(segment.id))
  const [draft, setDraft] = useState<string | null>(null)
  const needsSub = !segment.vietnamese && segment.language !== 'vietnamese' && segment.language !== 'vi'

  const save = async () => {
    const text = draft?.trim()
    setDraft(null)
    if (!text || text === segment.content) return
    try {
      const next = await api.audio.updateSegment(segment.id, text)
      useVoice.getState().handle({ type: 'segment-update', segment: next })
    } catch (error) {
      report(error)
    }
  }
  const remove = () =>
    api.audio.deleteSegment(segment.id)
      .then(() => useVoice.setState((s) => ({ segments: s.segments.filter((x) => x.id !== segment.id) })))
      .catch(report)

  return (
    <div className="row group">
      <SourceAvatar source={segment.source} hidden={!first} />
      <div className="flex max-w-[78%] min-w-0 flex-col items-start">
      {first && <span className="px-1 pb-0.5 text-[10px] text-neutral-400">Nội dung đã nghe · {SOURCES[segment.source][0]}</span>}
      <div className="bubble bubble-them">
        {draft === null ? (
          <p className="text-[14px] leading-snug select-text">{segment.content}</p>
        ) : (
          <textarea autoFocus className="field-sizing-content w-52 resize-none bg-transparent text-[14px] outline-none" value={draft}
            onChange={(e) => setDraft(e.target.value)} onBlur={save}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }} />
        )}
        {segment.vietnamese && <Subtitle>{segment.vietnamese}</Subtitle>}
        {needsSub && (failed ? (
          <button className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-700" onClick={() => {
            useVoice.setState((s) => ({ untranslated: s.untranslated.filter((id) => id !== segment.id) }))
            api.audio.retranslate(segment.id).catch(report)
          }}><Languages size={11} /> Dịch lại</button>
        ) : <span className="dots mt-1.5" aria-label="Đang dịch"><i /><i /><i /></span>)}
        <MessageFooter at={segment.createdAt}>
          {!segment.messageId && (
            // Edit and delete only show when hovering a message, to reduce clutter and avoid mis-clicks.
            <span className="flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
              <IconButton icon={Pencil} size={13} className="ib-flat" tip={{ title: 'Sửa câu nghe nhầm' }} onClick={() => setDraft(segment.content)} />
              <IconButton icon={Trash2} size={13} className="ib-flat" tip={{ title: 'Xóa câu này' }} onClick={remove} />
            </span>
          )}
          <CopyButton text={segment.content} />
        </MessageFooter>
      </div>
      </div>
    </div>
  )
}

/** Rewriting replaces the current reply so it asks first; a failed reply is retried at once. */
function Regenerate({ failed, onConfirm }: { failed: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return <IconButton icon={RotateCw} size={13} className="ib-flat" align="right" tip={{ title: failed ? 'Thử lại' : 'Soạn cách nói khác' }}
      onClick={() => (failed ? onConfirm() : setAsking(true))} />
  }
  return (
    <span role="group" aria-label="Xác nhận soạn lại" className="mr-1 flex items-center gap-2 text-[11px] text-neutral-500">
      Soạn lại?
      <button type="button" className="cursor-pointer font-semibold text-brand hover:underline" onClick={() => { setAsking(false); onConfirm() }}>Có</button>
      <button type="button" className="cursor-pointer hover:text-ink" onClick={() => setAsking(false)}>Không</button>
    </span>
  )
}

function Suggestion({ message }: { message: Message }) {
  const report = useVoice((s) => s.report)
  const waiting = message.status === 'pending' || message.status === 'streaming'
  const failed = message.status === 'error' || message.status === 'cancelled'
  const { say, vi } = parseReply(message.content)
  return (
    <div className="row group flex-row-reverse">
      <MyAvatar />
      <div className="bubble bubble-ai">
        <p className="flex items-center justify-between gap-2 pb-1 text-[10px] font-semibold text-leaf">
          Gợi ý trả lời
          {message.model && <span className="rounded-full bg-white px-1.5 py-px font-medium text-neutral-500">{modelLabel(message.model)}</span>}
        </p>
        {say ? <p className="text-[15px] leading-relaxed font-medium whitespace-pre-wrap select-text">{say}</p>
          : waiting ? <span className="dots"><i /><i /><i /></span> : null}
        {/* If the suggested language is Vietnamese the subtitle would just repeat the line above. */}
        {vi && vi !== say && <Subtitle>{vi}</Subtitle>}
        {failed && <p className="mt-1 text-[11px] text-rose-600 select-text">{message.status === 'cancelled' ? 'Đã hủy' : message.error}</p>}
        <MessageFooter at={message.createdAt}>
          {!waiting && (
            <>
              <Regenerate failed={failed} onConfirm={() => void api.chat.retry(message.id).catch(report)} />
              {say && <CopyButton text={say} />}
            </>
          )}
        </MessageFooter>
      </div>
    </div>
  )
}

function Typed({ message }: { message: Message }) {
  return (
    <div className="row flex-row-reverse">
      <MyAvatar />
      <div className="bubble bubble-me max-w-[78%]">
        <p className="text-[13px] select-text">{message.content}</p>
        <MessageFooter at={message.createdAt}><CopyButton text={message.content} /></MessageFooter>
      </div>
    </div>
  )
}

type Item = { at: string } & ({ segment: Segment } | { message: Message })

export function Conversation() {
  const { messages, segments, partials, currentId } = useVoice()
  const scroller = useRef<HTMLDivElement>(null)
  const follow = useRef(true)

  // The "User" turn from speech has already appeared as individual sentences, so only hand-typed messages and suggested replies are drawn.
  const items: Item[] = [
    ...segments.map((segment) => ({ at: segment.createdAt, segment })),
    ...messages.filter((m) => m.role === 'Assistant' || m.inputType === 'Text').map((message) => ({ at: message.createdAt, message }))
  ].sort((a, b) => a.at.localeCompare(b.at))

  useEffect(() => {
    const el = scroller.current
    if (el && follow.current) el.scrollTop = el.scrollHeight
  }, [messages, segments, partials])

  return (
    <div ref={scroller} data-lookup className="scroll flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-3 pt-3 pb-12"
      onScroll={(e) => {
        const el = e.currentTarget
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
      }}>
      {!items.length && !Object.values(partials).some(Boolean) && (
        <div className="flex min-h-full flex-col items-center justify-center gap-3 text-center">
          <ToolMark size={84} />
          <p className="text-[18px] font-semibold">Bắt đầu cuộc trò chuyện</p>
          <p className="max-w-[250px] text-[12px] leading-relaxed text-neutral-500">Bấm nút micro. Nội dung đã nghe hiện bên trái kèm tiếng Việt, gợi ý trả lời tự xuất hiện bên phải.</p>
          {currentId && <div className="w-full pt-1"><SessionSetup key={currentId} /></div>}
        </div>
      )}
      {items.map((item, i) => {
        if ('segment' in item) {
          const previous = items[i - 1]
          const first = !previous || !('segment' in previous) || previous.segment.source !== item.segment.source
          return <Line key={item.segment.id} segment={item.segment} first={first} />
        }
        return item.message.role === 'Assistant'
          ? <Suggestion key={item.message.id} message={item.message} />
          : <Typed key={item.message.id} message={item.message} />
      })}
      {(Object.entries(partials) as [AudioSource, string | undefined][]).map(([source, partial]) =>
        partial ? <Partial key={source} source={source} text={partial} /> : null)}
    </div>
  )
}

function Partial({ source, text }: { source: AudioSource; text: string }) {
  return (
    <div className="row opacity-60">
      <SourceAvatar source={source} />
      <div className="bubble bubble-them max-w-[78%]">
        <p className="text-[14px] italic">{text}…</p>
      </div>
    </div>
  )
}
