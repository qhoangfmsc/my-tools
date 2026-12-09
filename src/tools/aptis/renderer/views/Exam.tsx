/** Exam practice: only exam sets, all five parts of Aptis General. */
import { BookOpenText, Check, Headphones, ListChecks, LoaderCircle, Mic, PenLine, Plus, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { reportError } from '../../../../core/renderer/store'
import type { PaperSets, Skill4 } from '../../shared/api'
import { LISTENING, READING, SPEAKING, WRITING_SETS } from '../../shared/content'
import { coreExam } from '../../shared/quiz'
import { api } from '../api'
import { PAGE } from '../components/ui'
import { useAptis } from '../store'
import { Listening, Reading } from './papers/Receptive'
import { Speaking, Writing } from './papers/Productive'

const SKILLS: { id: Skill4; label: string; minutes: number; icon: LucideIcon }[] = [
  { id: 'reading', label: 'Reading', minutes: 35, icon: BookOpenText },
  { id: 'listening', label: 'Listening', minutes: 40, icon: Headphones },
  { id: 'writing', label: 'Writing', minutes: 50, icon: PenLine },
  { id: 'speaking', label: 'Speaking', minutes: 12, icon: Mic }
]
const BUILT_IN: PaperSets = { reading: READING, listening: LISTENING, writing: WRITING_SETS, speaking: SPEAKING }

export function Paper({ skill, id }: { skill: Skill4; id: string }) {
  const papers = useAptis((s) => s.papers)
  const all = [...BUILT_IN[skill], ...papers[skill]]
  const data = all.find((s) => s.id === id) ?? all[0]!
  if (skill === 'reading') return <Reading key={data.id} data={data as PaperSets['reading'][number]} />
  if (skill === 'listening') return <Listening key={data.id} data={data as PaperSets['listening'][number]} />
  if (skill === 'writing') return <Writing key={data.id} data={data as PaperSets['writing'][number]} />
  return <Speaking key={data.id} data={data as PaperSets['speaking'][number]} />
}

// Generating a set takes a few minutes: switching screens and returning still shows it is generating.
const composing = new Set<Skill4>()

function NewPaper({ skill }: { skill: Skill4 }) {
  const setPapers = useAptis((s) => s.setPapers)
  const [, redraw] = useState(0)
  const busy = composing.has(skill)
  const compose = async () => {
    composing.add(skill)
    redraw((n) => n + 1)
    try {
      setPapers(await api.ai.paper(skill))
    } catch (error) {
      reportError(error)
    } finally {
      composing.delete(skill)
      redraw((n) => n + 1)
    }
  }
  return (
    <button type="button" className="chip inline-flex items-center gap-1 !py-1.5 !text-leaf" disabled={busy} onClick={compose} title="AI soạn đề mới, mất khoảng 1–3 phút">
      {busy ? <><LoaderCircle size={12} className="animate-spin" />Đang soạn…</> : <><Plus size={12} />Đề mới</>}
    </button>
  )
}

export function Exam() {
  const { start, open, progress, papers } = useAptis()
  const taken = new Set(progress.history.filter((h) => h.kind === 'exam').map((h) => h.label))
  return (
    <div className={PAGE}>
      <Section icon={ListChecks} title="Ngữ pháp & Từ vựng" minutes={25}>
        <button type="button" className="btn" onClick={() => start({ kind: 'exam', label: 'Core', questions: coreExam(), limit: 25 * 60 })}>Làm đề 50 câu</button>
      </Section>
      {SKILLS.map((skill) => (
        <Section key={skill.id} icon={skill.icon} title={skill.label} minutes={skill.minutes}>
          {[...BUILT_IN[skill.id], ...papers[skill.id]].map((set, i) => {
            const done = taken.has(`${skill.label} · ${set.title}`)
            return (
              <button key={set.id} type="button" title={set.title} className="btn btn-soft" onClick={() => open({ name: 'paper', skill: skill.id, id: set.id })}>
                {done && <Check size={13} className="text-emerald-600" />}Đề {i + 1}
              </button>
            )
          })}
          <NewPaper skill={skill.id} />
        </Section>
      ))}
      <p className="text-center text-[11px] text-neutral-500">Đề luyện theo định dạng Aptis General, không phải đề thật.</p>
    </div>
  )
}

function Section({ icon: Icon, title, minutes, children }: { icon: LucideIcon; title: string; minutes: number; children: ReactNode }) {
  return (
    <section className="space-y-2.5 rounded-[22px] bg-petal p-3.5">
      <p className="flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-white text-brand"><Icon size={17} /></span>
        <span className="text-[14px] font-semibold">{title}</span>
        <span className="ml-auto text-[12px] text-neutral-500">{minutes} phút</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </section>
  )
}
