import type { ReactNode } from 'react'
import appIcon from '../assets/app-icon.png'
import { avatarColor, chatRows, initialOf, timeLabel, dayLabel } from '../../shared/chat'
import { HOST_ID, type LanMessage } from '../../shared/lan'

/** (The avatar leaves `mb-[18px]` = the time row's height, so it lines up with the last message rather than the time.) */
/** Messaging-style rounding: a message joined to the one above/below gets a smaller radius on the joined side. */
function corners(mine: boolean, first: boolean, last: boolean): string {
  const join = mine ? ['rounded-tr-[6px]', 'rounded-br-[6px]'] : ['rounded-tl-[6px]', 'rounded-bl-[6px]']
  return `rounded-[18px] ${first ? '' : join[0]} ${last ? '' : join[1]}`
}

/**
 * The chat room's message list, shared by the app and the web page: consecutive messages from one person sit close together,
 * bold name on top of a cluster, time at the end of a cluster, a date label when a new day starts, a round avatar beside other people.
 * `isMine` says which messages belong to the viewer; `card` renders the invite card of a shared message.
 */
export function Thread({ messages, isMine, card }: { messages: LanMessage[]; isMine: (m: LanMessage) => boolean; card: (m: LanMessage) => ReactNode }) {
  const now = Date.now()
  return (
    <>
      {chatRows(messages).map((row) => {
        if (row.type === 'day') {
          return (
            <div key={row.key} className="my-3 flex justify-center">
              <span className="rounded-full bg-black/5 px-3 py-0.5 text-[11px] font-semibold text-neutral-500">{dayLabel(row.at, now)}</span>
            </div>
          )
        }
        const { group } = row
        const mine = isMine(group.messages[0]!)
        const tint = avatarColor(group.name)
        const lastAt = group.messages.at(-1)!.at
        return (
          <div key={row.key} className={`mt-2.5 flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
            {!mine && (
              group.from === HOST_ID
                ? <img src={appIcon} alt="" width={28} height={28} className="mb-[18px] size-7 shrink-0 rounded-full" />
                : <span aria-hidden className="mb-[18px] grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold" style={tint}>{initialOf(group.name)}</span>
            )}
            <div className={`flex min-w-0 max-w-[80%] flex-col gap-0.5 ${mine ? 'items-end' : 'items-start'}`}>
              {!mine && (
                <span className="flex items-center gap-1.5 px-1 text-[12px]">
                  <b className="font-bold text-ink">{group.name}</b>
                  {group.host && <span className="rounded-full bg-leaf-soft px-1.5 py-px text-[10px] font-bold text-leaf">Chủ phòng</span>}
                </span>
              )}
              {group.messages.map((m, i) => (
                m.share ? <div key={m.id} className="w-full">{card(m)}</div> : (
                  <p key={m.id} title={new Date(m.at).toLocaleString('vi-VN')}
                    className={`px-3 py-1.5 break-words whitespace-pre-wrap ${corners(mine, i === 0, i === group.messages.length - 1)} ${mine ? 'bg-brand text-white' : 'bg-petal text-ink'}`}>{m.text}</p>
                )
              ))}
              <time dateTime={new Date(lastAt).toISOString()} className="px-1 text-[11px] text-neutral-400">{timeLabel(lastAt)}</time>
            </div>
          </div>
        )
      })}
    </>
  )
}
