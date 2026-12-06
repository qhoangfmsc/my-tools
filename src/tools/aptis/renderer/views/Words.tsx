/** Chặng từ mới của buổi học: học từng từ (xem, nghe, nói theo), cuối buổi mới làm bài tập về chúng. */
import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { wordsDone } from '../../shared/progress'
import { wordPractice } from '../../shared/quiz'
import { NEW_WORDS, nextWords, wordCard, wordsExhausted, type VocabWord } from '../../shared/words'
import { Practice } from '../components/Quiz'
import { Bar, PAGE } from '../components/ui'
import { SayBack } from '../components/Voice'
import { speak, stopSpeaking } from '../speech'
import { useAptis } from '../store'
import { WordCard } from './WordCard'

// Mười từ của buổi chốt một lần: đưa vào sổ ôn rồi thì danh sách không được đổi theo.
const batches = new Map<string, VocabWord[]>()
// "Tham thêm" mười từ nữa là một lượt mới: hạt giống đổi để ra những từ khác.
const extra = new Map<string, number>()
// Đã đi hết kho thì mười từ là từ bất kỳ để ôn, không còn là từ mới.
const revising = new Set<string>()
const batchOf = (session: string) => {
  if (!batches.has(session)) {
    const { cards } = useAptis.getState().progress
    batches.set(session, nextWords(cards, NEW_WORDS, `${session}:${extra.get(session) ?? 0}`))
    // Có từ đã học trong lượt (hết kho, hoặc còn lẻ vài từ mới được bù) thì là lượt ôn.
    if (batches.get(session)!.some((w) => wordCard(w.w) in cards)) revising.add(session)
    else revising.delete(session)
  }
  return batches.get(session)!
}

/** Chặng từ của buổi đang là ôn từ bất kỳ (đã hết từ mới) hay vẫn là từ mới. */
export const isRevising = (session: string) => revising.has(session)

export function WordsLearn({ session, onDone }: { session: string; onDone: () => void }) {
  const act = useAptis((s) => s.act)
  const [already] = useState(() => wordsDone(useAptis.getState().progress, useAptis.getState().today))
  const [more, setMore] = useState(false)
  const words = useMemo(() => batchOf(session), [session, more])
  const saved = useAptis((s) => s.progress.steps?.[`words:${s.today}`])
  const [at, setAt] = useState(() => Math.min(saved ?? 0, NEW_WORDS - 1))
  const word = words[at]

  if (already && !more && !batches.has(session)) {
    return (
      <div className={`${PAGE} text-center`}>
        <p className="text-[40px]">🎒</p>
        <p className="text-[16px] font-semibold">Hôm nay bạn đã học đủ {NEW_WORDS} từ</p>
        <button type="button" className="btn w-full !py-3" onClick={onDone}>Đi tiếp</button>
        <button type="button" className="btn btn-soft" onClick={() => (extra.set(session, (extra.get(session) ?? 0) + 1), batches.delete(session), setMore(true))}>Tham thêm {NEW_WORDS} từ nữa</button>
      </div>
    )
  }
  if (!word) return <div className={PAGE}><p>Bạn đã đi hết kho 3000 từ. Quá đỉnh!</p><button type="button" className="btn" onClick={onDone}>Đi tiếp</button></div>
  const next = async () => {
    stopSpeaking()
    if (at + 1 < words.length) {
      speak(words[at + 1]!.w)
      void act({ type: 'step', id: `words:${useAptis.getState().today}`, at: at + 1 })
      return setAt(at + 1)
    }
    await act({ type: 'words', cards: words.map((w) => wordCard(w.w)), review: revising.has(session) })
    onDone()
  }
  return (
    <>
      <div className={PAGE}>
        <div className="space-y-1">
          <p className="flex justify-between text-[12px] text-neutral-500"><span>Từ {at + 1}/{words.length}</span><span>{revising.has(session) ? `${NEW_WORDS} từ bất kỳ để ôn` : `${NEW_WORDS} từ mới`}</span></p>
          <Bar value={at + 1} max={words.length} label="Các từ hôm nay" />
        </div>
        <p className="rounded-2xl bg-blush px-4 py-3 text-[14px] leading-relaxed font-medium">👉 Nghe từ, đọc to theo, xem loại từ, nghĩa và ba câu ví dụ. Rồi bấm “Nói theo” đọc câu ví dụ đầu.</p>
        <WordCard key={word.w} word={word} />
        <SayBack key={`say-${word.w}`} text={word.x?.[0] ?? word.w} vi={word.x?.[1]} />
      </div>
      <div className="flex justify-center gap-2 pt-2">
        {at > 0 && <button type="button" className="btn btn-soft !py-2.5" onClick={() => setAt(at - 1)}>Lùi</button>}
        <button type="button" className="btn !px-8 !py-2.5" onClick={next}>{at + 1 === words.length ? 'Xong phần học' : 'Từ tiếp theo'}<ArrowRight size={14} /></button>
      </div>
    </>
  )
}

/** Bài tập về mười từ vừa học; mở lại sau khi tắt app (danh sách đã mất) thì để phần Ôn tập hỏi. */
export function WordsQuiz({ session, onDone }: { session: string; onDone: () => void }) {
  const open = useAptis((s) => s.open)
  const words = batches.get(session)
  const questions = useMemo(() => (words ? wordPractice(words) : []), [session])
  if (!questions.length) {
    return (
      <div className={`${PAGE} text-center`}>
        <p className="text-[16px] font-semibold">Các từ hôm nay đã vào sổ ôn</p>
        <p className="text-neutral-500">Cô sẽ hỏi lại ở phần Ôn tập.</p>
        <button type="button" className="btn w-full !py-3" onClick={onDone}>Đi tiếp</button>
      </div>
    )
  }
  return <Practice flow session={{ kind: 'words', label: revising.has(session) ? `${words!.length} từ ôn bất kỳ` : `${words!.length} từ mới`, questions }} onExit={() => open(null)} onDone={onDone} />
}
