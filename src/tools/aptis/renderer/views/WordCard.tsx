import { allExamples, mainSense, POS_NAMES, type VocabWord } from '../../shared/words'
import { Say } from '../components/ui'
import { posTone } from './lesson/Reading'

const FORMS: [label: string, note: string][] = [['V1', 'nguyên mẫu'], ['V2', 'quá khứ'], ['V3', 'phân từ II'], ['V-ing', 'đang làm']]

/** One word card: the part of speech written in full, the meaning for the part of speech being learned, the English definition, three example sentences. */
export function WordCard({ word, example = true }: { word: VocabWord; example?: boolean }) {
  const { pos, vi } = mainSense(word)
  return (
    <div className="space-y-2.5 rounded-[22px] bg-petal p-4">
      <div className="text-center">
        <p className="flex items-center justify-center gap-1 text-[30px] font-semibold select-text">{word.w}<Say text={word.w} size={20} slow /></p>
        <p className="text-[12px] text-neutral-500 select-text">{word.i}{!word.t && word.f.length > 0 && ` · ${word.f.slice(0, 4).join(', ')}`}</p>
      </div>
      {pos && <p className="text-center"><span className={`inline-block rounded-full px-3 py-0.5 text-[12px] font-semibold ${posTone(pos)}`}>{POS_NAMES[pos] ?? pos}</span></p>}
      {vi && <p className="text-center text-[16px] font-medium select-text">{vi}</p>}
      {word.d && <p className="text-center text-[12.5px] text-neutral-600 select-text">{word.d}</p>}
      {word.t && (
        <div className="rounded-2xl bg-white p-2">
          <div className="grid grid-cols-4 gap-1 text-center">
            {FORMS.map(([label, note], i) => (
              <div key={label} className="rounded-xl bg-petal/60 px-1 py-1.5">
                <p className="text-[10.5px] font-semibold text-neutral-500">{label}</p>
                <p className="text-[14px] font-semibold break-words select-text">{word.t![i]}</p>
                <p className="text-[10px] text-neutral-400">{note}</p>
              </div>
            ))}
          </div>
          <p className="mt-1 flex items-center justify-center gap-1 text-[11px] text-neutral-500"><Say text={word.t.join('. ')} size={16} />Nghe cả bốn dạng</p>
        </div>
      )}
      {example && allExamples(word).length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-neutral-500">Ví dụ</p>
          {allExamples(word).map(([en, vn]) => (
            <div key={en} className="flex items-start gap-1 rounded-2xl bg-white p-2"><Say text={en} slow /><p className="pt-1 select-text">{en}<span className="block text-[12px] text-neutral-500">{vn}</span></p></div>
          ))}
        </div>
      )}
      {word.m && (
        <div>
          <p className="text-[11px] font-semibold text-neutral-500">Họ từ</p>
          <ul className="mt-1 ml-1 space-y-1 border-l-2 border-black/10 pl-3">
            {word.m.map(([w, p, meaning]) => (
              <li key={w + p} className="flex items-baseline gap-1.5">
                <span className={`w-[5.2rem] shrink-0 rounded-md text-center text-[10px] font-semibold ${posTone(p)}`}>{POS_NAMES[p]?.split(' - ')[0] ?? p}</span>
                <span className={`shrink-0 font-medium select-text ${w === word.w ? 'text-brand' : ''}`}>{w}</span>
                <span className="truncate text-[12px] text-neutral-500">{meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
