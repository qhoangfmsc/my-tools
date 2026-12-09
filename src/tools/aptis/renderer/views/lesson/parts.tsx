/** Shared UI pieces of lessons: listen to a whole passage, dialogue lines, sentence pairs, word-swap sentence patterns. */
import { Square, Volume2 } from 'lucide-react'
import { useState } from 'react'
import type { Practical } from '../../../shared/content'
import type { Member } from '../../../shared/vocab'
import { Say } from '../../components/ui'
import { SayBack } from '../../components/Voice'
import { posTone } from './Reading'
import { SLOW, speak, speakLines, stopSpeaking, type Line } from '../../speech'

export function PlayAll({ lines, label }: { lines: Line[]; label: string }) {
  const [playing, setPlaying] = useState(false)
  const play = (rate?: number) => {
    setPlaying(true)
    speakLines(lines, rate, () => setPlaying(false))
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn" onClick={() => play()}><Volume2 size={14} />{label}</button>
      <button type="button" className="btn btn-soft" onClick={() => play(SLOW)}>🐢 Chậm</button>
      {playing && <button type="button" className="btn btn-soft" onClick={() => (stopSpeaking(), setPlaying(false))}><Square size={12} />Dừng</button>}
    </div>
  )
}

export const Script = ({ lines }: { lines: [string, string][] }) => (
  <div className="space-y-1">
    {lines.map(([who, text], i) => who
      ? <div key={i} className="flex items-start gap-1 rounded-2xl bg-petal p-2"><Say text={text} slow /><p className="pt-1 select-text"><b className="mr-1 text-brand">{who}:</b>{text}</p></div>
      : <p key={i} className="px-2 text-[12px] text-neutral-500 italic">{text}</p>)}
  </div>
)

export const Pairs = ({ list }: { list: [string, string][] }) => (
  <div className="space-y-1">
    {list.map(([en, vi]) => (
      <div key={en} className="flex items-start gap-1 rounded-2xl bg-petal p-2">
        <Say text={en} slow /><p className="pt-1 select-text"><span className="text-[14px] font-medium">{en}</span><span className="block text-[12px] text-neutral-500">{vi}</span></p>
      </div>
    ))}
  </div>
)

export type PatternProps = Practical['patterns'][number] & { meanings?: string[] }

export function Pattern({ frame, vi, options, meanings }: PatternProps) {
  const [chosen, setChosen] = useState(options[0]!)
  // A frame with two blanks writes the choice as "part one — part two".
  const fill = (text: string) => chosen.split(' — ').reduce((out, part) => out.replace('___', part), text)
  return (
    <div className="space-y-2">
      <div className="rounded-[20px] bg-blush p-3 text-center">
        <p className="text-[16px] font-semibold">{frame}</p>
        <p className="text-[12px] text-neutral-500">{meanings ? vi.replace('___', meanings[options.indexOf(chosen)]!) : vi}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          {options.map((o) => <button key={o} type="button" className={`chip ${o === chosen ? 'chip-on' : ''}`} onClick={() => (setChosen(o), speak(o.split(' — ').reduce((out, part) => out.replace('___', part), frame)))}>{o}</button>)}
        </div>
      </div>
      <SayBack key={chosen} text={fill(frame)} />
    </div>
  )
}


export function Families({ families }: { families: Member[][] }) {
  return (
    <>
      <h2>Họ từ trong chương</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2">
        {families.map((members) => (
          <ul key={members[0]!.word} className="space-y-1 rounded-[20px] bg-petal p-3">
            {members.map((m) => (
              <li key={m.word + m.pos} className="flex items-center gap-1.5">
                <Say text={m.word} />
                <span className={`w-9 shrink-0 rounded-md text-center text-[10px] font-semibold ${posTone(m.pos)}`}>{m.pos}</span>
                <span className="shrink-0 font-medium select-text">{m.word}</span>
                <span className="truncate text-[12px] text-neutral-500">{m.vi}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </>
  )
}
