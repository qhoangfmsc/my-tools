import { describe, expect, it } from 'vitest'
import { paperSchema, parseChat, parseGrade, parsePaper, parseReview, practiceInput } from '../src/tools/aptis/main/ai'
import { dueReminder } from '../src/tools/aptis/main/reminder'
import { actionSchema, progressSchema } from '../src/tools/aptis/main/schema'
import { CORE, COURSE, LESSONS, LISTENING, READING, SPEAKING, STAGES, UNITS, VOA, WRITING_SETS } from '../src/tools/aptis/shared/content'
import { PATH, TOPICS, topicOf } from '../src/tools/aptis/shared/content/path'
import { lessonEmoji, SHELVES } from '../src/tools/aptis/shared/content/shelves'
import { chapterCards, chapterMinutes, dateDrill, dateForms, lessonDrill, mixDrill, practiceMaterial, quickDrill, segmentMinutes, sessionMinutes, suffixed, vary } from '../src/tools/aptis/shared/drill'
import { guideMinutes, guidePlan } from '../src/tools/aptis/shared/guide'
import { TRIES } from '../src/tools/aptis/shared/content/tries'
import { familiesOf, lessonWords, variantsOf } from '../src/tools/aptis/shared/vocab'
import { compare, SPOKEN_PASS } from '../src/tools/aptis/shared/match'
import { addDays, chapterScore, dailyPicks, dueCards, EMPTY, plan, shakyChapter, statusOf, reduce, skillStats, streak, weakCards, type Progress } from '../src/tools/aptis/shared/progress'
import { aiQuestion, blanked, cardsOf, coreExam, describe as about, formsOf, hasCard, isRight, lessonPractice, levelFrom, levelTest, numberDrill, reviewQuiz, skillOf, spellingDrill, wordPractice, type Question } from '../src/tools/aptis/shared/quiz'
import { ROUND_SIZE, buildReview, estimateMinutes, experience, groupOf, MAX_MINUTES, partOf, reviewFocus, reviewMaterial, reviewRequest, THINK_SECONDS, tierOf, TIERS } from '../src/tools/aptis/shared/review'
import { briefing, closing, cue, hint, listing, plain, reaction, segments } from '../src/tools/aptis/shared/teacher'
import { LEARNABLE, nextWords, wordCard, wordProgress, WORDS, wordsExhausted } from '../src/tools/aptis/shared/words'

/** Repeatable randomness, so a failure, if any, can be reproduced. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const countWords = (text: string) => text.trim().split(/\s+/).length
const unique = (list: string[]) => new Set(list).size === list.length

function sound(q: Question) {
  if (q.kind === 'choice') {
    expect(q.options.length, q.prompt).toBe(3)
    expect(unique(q.options), `${q.prompt}: ${q.options}`).toBe(true)
    expect(q.options.every(Boolean), q.prompt).toBe(true)
    expect(q.options).toContain(q.answer)
  } else if (q.kind === 'type') {
    expect(q.accept[0], q.prompt).toBeTruthy()
    expect(isRight(q.accept[0]!, q.accept)).toBe(true)
  } else if (q.kind === 'order') {
    expect([...q.words].sort()).toEqual(q.answer.replace(/[.?!]$/, '').split(' ').sort())
    expect(isRight(q.answer.replace(/[.?!]$/, ''), [q.answer])).toBe(true)
  } else if (q.kind === 'speak') {
    expect(compare(q.target, q.target).score, q.target).toBe(1)
  } else {
    expect(unique(q.pairs.map((p) => p.left))).toBe(true)
    expect(unique(q.pairs.map((p) => p.right))).toBe(true)
  }
}

const allDue = (cards: string[]): Progress => ({ ...EMPTY, cards: Object.fromEntries(cards.map((c) => [c, { box: 3, due: '2000-01-01' }])) })

describe('content', () => {
  it('lesson ids are unique, cards are unique, the path interleaves all three kinds', () => {
    expect(unique(LESSONS.map((l) => l.id))).toBe(true)
    expect(unique(LESSONS.flatMap(cardsOf))).toBe(true)
    expect(LESSONS).toHaveLength(UNITS.length + COURSE.length + CORE.length)
    expect(LESSONS.slice(0, 3).map((l) => l.id)).toEqual([UNITS[0]!.id, 'voa-01', CORE[0]!.id])
    for (const s of STAGES) expect(LESSONS.some((l) => l.stage === s.id)).toBe(true)
  })
  it('library: each lesson sits on exactly one shelf, the basics cover letters, numbers, times', () => {
    const placed = SHELVES.flatMap((s) => s.groups.flatMap((g) => g.lessons))
    expect(placed.every(Boolean)).toBe(true)
    expect(unique(placed.map((l) => l.id))).toBe(true)
    expect(placed).toHaveLength(LESSONS.length)
    const basic = SHELVES[0]!.groups.flatMap((g) => g.lessons.map((l) => l.id))
    expect(basic).toEqual(expect.arrayContaining(['alphabet', 'numbers', 'ordinals', 'num-life', 'time', 'calendar', 'ipa']))
    expect(placed.every((l) => lessonEmoji(l))).toBe(true)
  })
  it('listen-and-pick rows have no duplicate meanings, decimal numbers are not graded wrongly', () => {
    for (const lesson of CORE.filter((l) => l.rowQuiz === 'pairs')) {
      expect(unique(lesson.rows!.map((r) => r.note).filter(Boolean)), lesson.id).toBe(true)
      expect(unique(lesson.rows!.map((r) => r.label)), lesson.id).toBe(true)
    }
    expect(isRight('35', ['3.5'])).toBe(false)
    const parts = LESSONS.find((l) => l.id === 'num-parts')!
    for (let seed = 1; seed <= 40; seed++) {
      for (const q of lessonPractice(parts, allDue(cardsOf(parts)), seeded(seed * 13))) {
        if (q.kind === 'type' && q.accept[0] === '3.5') expect(q.accept).toEqual(['3.5'])
      }
    }
  })
  it('every lesson yields valid questions, both easy and hard types', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const rng = seeded(seed * 97)
      for (const lesson of LESSONS) {
        for (const q of [...lessonPractice(lesson, null, rng), ...reviewQuiz(allDue(cardsOf(lesson)), '2026-01-01', rng, 200)]) sound(q)
      }
    }
  }, 60_000)
  it('practice lessons have enough sentences, exercises and model essays of the right length', () => {
    expect(UNITS.length).toBeGreaterThanOrEqual(16)
    const voa = new Set(VOA.map((v) => v.n))
    for (const lesson of UNITS) {
      const u = lesson.unit!
      expect(u.phrases.length, lesson.id).toBeGreaterThanOrEqual(12)
      expect(u.phrases.every(([en, vi]) => en && vi), lesson.id).toBe(true)
      expect(u.model.every(([en, vi]) => en && vi), lesson.id).toBe(true)
      expect(u.dialogue.every(([who, text]) => who && text), lesson.id).toBe(true)
      expect(u.talk.every(([q, a]) => q && a), lesson.id).toBe(true)
      expect(u.patterns.every((p) => p.frame.includes('___') && p.options.length >= 3), lesson.id).toBe(true)
      expect(u.voa.every((n) => voa.has(n)), lesson.id).toBe(true)
      expect(cardsOf(lesson).length, lesson.id).toBeGreaterThanOrEqual(30)
      expect(countWords(u.writing.model), lesson.id).toBeGreaterThanOrEqual(u.writing.min)
      expect(countWords(u.writing.model), lesson.id).toBeLessThanOrEqual(u.writing.max)
      for (const c of [...u.check, ...lesson.choices!]) expect(unique([c[1], c[2], c[3]]) && !!c[3], c[0]).toBe(true)
      for (const [stem, answer] of lesson.fills!) expect(stem.includes('___') && !!answer, stem).toBe(true)
    }
  })
  it('the VOA course has all 52 lessons, with dialogue, audio and exercises', () => {
    expect(VOA).toHaveLength(52)
    for (const lesson of COURSE) {
      const v = lesson.voa!
      expect(v.lines.length, lesson.id).toBeGreaterThanOrEqual(5)
      expect(v.audio, lesson.id).toMatch(/^https:\/\/voa-audio\.voanews\.eu\//)
      for (const video of [v.video, v.speaking, v.pronunciation]) if (video) expect(video).toMatch(/^https:\/\/voa-video-ns\.akamaized\.net\//)
      expect(cardsOf(lesson).length, lesson.id).toBeGreaterThanOrEqual(4)
    }
  })
  it('the 3000-word store has no duplicates, most words have a meaning and pronunciation', () => {
    expect(WORDS).toHaveLength(3000)
    expect(unique(WORDS.map((w) => w.w))).toBe(true)
    expect(WORDS.filter((w) => w.v && w.i).length).toBeGreaterThan(2900)
    expect(LEARNABLE.length).toBeGreaterThan(2800)
    for (let at = 0; at < LEARNABLE.length; at += 10) wordPractice(LEARNABLE.slice(at, at + 10), seeded(at + 7)).forEach(sound)
  }, 60_000)
  it('hand-written vocabulary, fill-in sentences and word families have complete data', () => {
    for (const lesson of CORE) {
      for (const w of lesson.words ?? []) expect([w.emoji, w.en, w.vi, w.ex].every(Boolean), w.en).toBe(true)
      for (const [stem, answer] of lesson.fills ?? []) expect(stem && answer, stem).toBeTruthy()
      for (const c of lesson.choices ?? []) expect(unique([c[1], c[2], c[3]]) && !!c[3], c[0]).toBe(true)
      for (const f of lesson.families ?? []) {
        expect(f.gap.sentence, f.base).toContain('___')
        expect(f.forms.flatMap((x) => x.word.split(', ')), f.base).toContain(f.gap.answer)
      }
    }
  })
  it('reading and listening sets are consistent', () => {
    for (const r of READING) {
      expect(r.p3.statements).toHaveLength(7)
      expect(r.p4.headings).toHaveLength(r.p4.paragraphs.length)
      expect(unique([...r.p4.headings, r.p4.extra])).toBe(true)
      expect(unique(r.p2.sentences)).toBe(true)
      for (const [, name] of r.p3.statements) expect(r.p3.people.map((p) => p[0])).toContain(name)
    }
    for (const l of LISTENING) {
      expect(unique([...l.p2.speakers.map((s) => s[1]), ...l.p2.extra])).toBe(true)
      for (const [, , a, b, c] of l.p1) expect(unique([a, b, c])).toBe(true)
    }
  })
  it('model essays match the length the prompt asks for', () => {
    const within = (text: string, min: number, max: number) => {
      expect(countWords(text), text).toBeGreaterThanOrEqual(min)
      expect(countWords(text), text).toBeLessThanOrEqual(max)
    }
    for (const w of WRITING_SETS) {
      for (const [, model] of w.p1) within(model, 1, 5)
      within(w.p2[1], 20, 30)
      for (const [, model] of w.p3) within(model, 30, 40)
      within(w.p4.informal[1], 40, 50)
      within(w.p4.formal[1], 120, 150)
    }
    expect(SPEAKING.every((s) => s.p1.length === 3 && s.p4.qs.length === 3)).toBe(true)
  })
})

describe('review and quiz', () => {
  const unitLesson = UNITS[1]!
  const learned = reduce(EMPTY, { type: 'lesson', id: unitLesson.id, done: true, cards: cardsOf(unitLesson), minutes: 30 }, '2026-01-01')

  it('a review after one lesson has enough questions and many types', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const quiz = reviewQuiz(learned, '2026-01-02', seeded(seed * 53))
      expect(quiz).toHaveLength(18)
      quiz.forEach(sound)
      expect(new Set(quiz.map((q) => (q.say ? 'listen' : q.kind))).size).toBeGreaterThanOrEqual(3)
    }
    expect(reviewQuiz(EMPTY, '2026-01-02')).toHaveLength(0)
  })
  it('reviews only what was learned, and sends exactly that to the AI', () => {
    const own = new Set(cardsOf(unitLesson))
    expect(reviewQuiz(learned, '2026-01-02', seeded(3)).every((q) => q.kind !== 'match' && own.has(q.card))).toBe(true)
    const material = reviewMaterial(learned, '2026-01-02', seeded(3))
    expect(material).toHaveLength(Math.min(40, tierOf(learned).ai + 16))
    expect(material.every((m) => own.has(m.card) && m.en && m.vi)).toBe(true)
    expect(reviewMaterial(EMPTY, '2026-01-02')).toHaveLength(0)
  })
  it('every card can be described and rebuilt', () => {
    for (const card of [...LESSONS.flatMap(cardsOf), wordCard('book')]) {
      expect(hasCard(card), card).toBe(true)
      expect(about(card)?.en, card).toBeTruthy()
    }
  })
  it('skill classification', () => {
    const questions = reviewQuiz(learned, '2026-01-02', seeded(11))
    for (const q of questions) {
      if (q.say) expect(skillOf(q)).toBe('listening')
      if (q.kind === 'speak') expect(skillOf(q)).toBe('speaking')
    }
    expect(skillOf(wordPractice(nextWords({}, 1), () => 0.01)[0]!)).toBe('vocab')
  })
  it('new words follow frequency and never repeat learned words', () => {
    const first = nextWords({})
    expect(first).toHaveLength(10)
    const next = nextWords(Object.fromEntries(first.map((w) => [wordCard(w.w), 1])))
    expect(next.some((w) => first.includes(w))).toBe(false)
  })
  it('Core has 50 non-repeating questions, the try-out has 24', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const exam = coreExam(seeded(seed * 71))
      expect(exam).toHaveLength(50)
      expect(unique(exam.map((q) => (q.kind === 'match' ? '' : q.card)))).toBe(true)
      exam.forEach(sound)
    }
    expect(levelTest(seeded(9))).toHaveLength(24)
    expect(numberDrill(seeded(2))).toHaveLength(10)
    spellingDrill(seeded(3)).forEach(sound)
    expect(levelFrom({ a1: 1 })).toBe('start')
    expect(levelFrom({ a1: 6, a2: 5, b1: 2 })).toBe('b1')
  })
  it('typed answers are graded ignoring case, curly quotes and trailing period', () => {
    expect(isRight('  Don’t  Work. ', ["don't work"])).toBe(true)
    expect(isRight('dont work', ["don't work"])).toBe(false)
  })
  it('speech comparison: ignores abbreviations, numbers, punctuation; points out unheard words', () => {
    expect(compare("I'm twenty-five years old.", 'I am 25 years old').score).toBe(1)
    const missed = compare('I come from Vietnam.', 'I from Vietnam')
    expect(missed.words.filter((w) => !w.ok).map((w) => w.text)).toEqual(['come'])
    expect(missed.score).toBeGreaterThan(SPOKEN_PASS)
    expect(compare('I come from Vietnam.', 'completely different').score).toBe(0)
  })
})

describe('review session with Teacher Globe', () => {
  const learn = (n: number) => LESSONS.slice(0, n).reduce((state, l) => reduce(state, { type: 'lesson', id: l.id, done: true, cards: cardsOf(l), minutes: l.minutes }, '2026-01-01'), EMPTY)

  it('the more learned the longer and harder the set, never over 15 minutes', () => {
    expect(tierOf(learn(1)).level).toBe(1)
    expect(tierOf(learn(40)).level).toBe(5)
    expect(experience(learn(8))).toBe(8)
    for (let i = 1; i < TIERS.length; i++) {
      expect(TIERS[i]!.size).toBeGreaterThan(TIERS[i - 1]!.size)
      expect(TIERS[i]!.hardRate).toBeGreaterThan(TIERS[i - 1]!.hardRate)
    }
    for (const t of TIERS) {
      expect(estimateMinutes(t.size)).toBeLessThanOrEqual(MAX_MINUTES)
      expect(t.ai).toBeLessThanOrEqual(20)
    }
  })
  it('the set has enough questions, takes only the chosen lessons, splits rounds by type, 30 seconds per question', () => {
    for (const n of [1, 5, 12, 25, 40]) {
      for (let seed = 1; seed <= 8; seed++) {
        const state = learn(n)
        const plan = buildReview(state, '2026-01-02', [], seeded(seed * 41 + n))
        expect(plan.questions, `${n} bài`).toHaveLength(plan.tier.size)
        plan.questions.forEach(sound)
        expect(plan.questions.every((q) => q.seconds === THINK_SECONDS)).toBe(true)
        expect(plan.focus.length).toBeGreaterThan(0)
        expect(plan.focus.every((t) => plan.learned.includes(t))).toBe(true)
        expect(plan.rounds[0]).toBe(0)
        plan.rounds.forEach((from, i) => expect(new Set(plan.questions.slice(from, plan.rounds[i + 1] ?? plan.questions.length).map(partOf)).size).toBe(1))
        expect(plan.parts.reduce((sum, [, count]) => sum + count, 0)).toBe(plan.questions.length)
      }
    }
    const many = learn(25)
    expect(buildReview(many, '2026-01-02', [], seeded(5)).focus.length).toBeLessThan(buildReview(many, '2026-01-02', [], seeded(5)).learned.length)
    expect(reviewFocus(EMPTY, '2026-01-02')).toEqual([])
    expect(reviewRequest(EMPTY, '2026-01-02')).toBeNull()
  })
  it('the AI-written questions decide which lessons are checked', () => {
    const state = learn(12)
    const card = cardsOf(LESSONS[0]!)[0]!
    const plan = buildReview(state, '2026-01-02', [{ type: 'speak', card, why: '', hint: 'gợi ý', prompt: 'Chào đi', target: 'Hello there.' }], seeded(2))
    expect(plan.focus).toContain(LESSONS[0]!.title)
    expect(plan.questions.filter((q) => q.ai)).toHaveLength(1)
    const fromFocus = plan.questions.filter((q) => q.kind !== 'match' && groupOf(q.card) === groupOf(card))
    expect(fromFocus.length).toBeGreaterThan(1)
  })
  it("Globe's instructions are complete: lessons learned, today's check, time, difficulty, parts", () => {
    const plan = buildReview(learn(12), '2026-01-02', [], seeded(8))
    const speech = briefing(plan, 3).map((b) => plain(b.text)).join(' ')
    for (const title of plan.focus.slice(0, 3)) expect(speech).toContain(title)
    expect(speech).toContain(`${plan.questions.length} câu`)
    expect(speech).toContain('30 giây')
    expect(speech).toContain('10 giây')
    expect(speech).toContain(`cấp ${plan.tier.level} trên 5`)
    expect(listing(['A', 'B', 'C'])).toBe('A, B và C')
    expect(listing(['A', 'B', 'C', 'D', 'E', 'F'])).toBe('A, B, C, D và 2 phần khác')
  })
  it('hints do not reveal the answer and keep the correct answer', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const q of buildReview(learn(20), '2026-01-02', [], seeded(seed * 29)).questions) {
        const { beat, removed } = hint(q, seeded(seed))
        if (q.kind === 'choice') {
          expect(removed).toBeTruthy()
          expect(removed).not.toBe(q.answer)
        }
        if (q.kind === 'speak') expect(plain(beat.text)).not.toContain(q.target)
        if (q.kind === 'order' && q.words.length > 2) expect(plain(beat.text)).not.toContain(q.answer)
        // A listening exercise is read again slowly but the text is not shown.
        if (q.say) {
          expect(beat.listen).toEqual({ text: q.say, slow: true })
          expect(cue(q, 'listen', 0, 10, true).listen?.text).toBe(q.say)
        }
      }
    }
  })
  it('reaction lines change with the result, English is marked to be read in the right voice', () => {
    expect(reaction({ ok: true, combo: 1, answer: 'x' }).face).toBe('happy')
    expect(reaction({ ok: true, combo: 3, answer: 'x' }).face).toBe('love')
    expect(reaction({ ok: false, combo: 0, answer: 'I am fine.' }).text).toContain('[[I am fine.]]')
    expect(reaction({ ok: false, combo: 0, answer: 'Tôi khỏe' }).text).toContain('“Tôi khỏe”')
    expect(reaction({ ok: false, timedOut: true, combo: 0, answer: 'a' }).face).toBe('angry')
    expect(closing(9, 10, null).face).toBe('love')
    expect(closing(2, 10, 'listen').text).toContain('Phần nghe')
    expect(segments('Đáp án là [[Hello.]] nha.')).toEqual([['vi', 'Đáp án là'], ['en', 'Hello.'], ['vi', 'nha.']])
  })
})

describe('progress', () => {
  const lesson = LESSONS[0]!
  const tick = (state: Progress, done: boolean, day: string) =>
    reduce(state, { type: 'lesson', id: lesson.id, done, cards: cardsOf(lesson), minutes: lesson.minutes }, day)
  const answer = (s: Progress, card: string, correct: boolean, day: string) => reduce(s, { type: 'answer', results: [{ card, correct, skill: 'talk' }] }, day)

  it('marking learned: check-in, schedules a review tomorrow; unmarking removes it all', () => {
    const learned = tick(EMPTY, true, '2026-03-01')
    expect(learned.days['2026-03-01']?.minutes).toBe(lesson.minutes)
    expect(dueCards(learned, '2026-03-01')).toHaveLength(0)
    expect(dueCards(learned, '2026-03-02')).toHaveLength(cardsOf(lesson).length)
    expect(tick(learned, true, '2026-03-01')).toBe(learned)
    expect(tick(learned, false, '2026-03-02')).toMatchObject({ learned: {}, cards: {}, days: {} })
  })
  it('a correct answer spaces the schedule, a wrong one goes back to the start and is remembered as often wrong', () => {
    const card = cardsOf(lesson)[0]!
    let state = answer(tick(EMPTY, true, '2026-03-01'), card, true, '2026-03-02')
    expect(state.cards[card]).toEqual({ box: 1, due: '2026-03-03' })
    expect(answer(state, card, true, '2026-03-02').cards[card]).toEqual(state.cards[card])
    state = answer(state, card, true, '2026-03-03')
    expect(state.cards[card]).toEqual({ box: 2, due: '2026-03-05' })
    state = answer(state, card, false, '2026-03-04')
    expect(state.cards[card]).toEqual({ box: 0, due: '2026-03-04', wrong: 1 })
    expect(weakCards(state)).toEqual([card])
  })
  it('per-skill statistics over a date range', () => {
    let state = answer(EMPTY, 'a', true, '2026-03-01')
    state = answer(state, 'b', false, '2026-03-09')
    expect(skillStats(state.days, '2026-03-09', 7).talk).toEqual([1, 0])
    expect(skillStats(state.days, '2026-03-09', 30).talk).toEqual([2, 1])
  })
  it("new words and lesson reviews count toward today's three jobs", () => {
    expect(plan(EMPTY, '2026-03-01')).toMatchObject({ reviewable: false, reviewed: false, words: 0, started: false, lessonDone: false })
    let state = reduce(EMPTY, { type: 'words', cards: ['v|book', 'v|work'] }, '2026-03-01')
    expect(reduce(state, { type: 'words', cards: ['v|book'] }, '2026-03-01')).toBe(state)
    state = reduce(state, { type: 'finish', kind: 'review', label: 'Ôn', correct: 1, total: 2 }, '2026-03-01')
    expect(plan(state, '2026-03-01')).toMatchObject({ reviewable: true, reviewed: true, words: 2 })
    const first = reduce(state, { type: 'lesson', id: PATH[0]!.id, done: true, cards: [], minutes: 20 }, '2026-03-01')
    expect(plan(first, '2026-03-01').upcoming.map((l) => l.id)).not.toContain(PATH[0]!.id)
  })
  it('writing and speaking sessions still check in without skewing the correct rate', () => {
    const state = reduce(EMPTY, { type: 'finish', kind: 'talk', label: 'Nói', correct: 0, total: 0, level: 'A2' }, '2026-03-01')
    expect(state.days['2026-03-01']).toMatchObject({ answers: 0 })
  })
  it('day streak', () => {
    const days = Object.fromEntries(['2026-02-27', '2026-02-28', '2026-03-01', '2026-02-01'].map((d) => [d, { lessons: [], minutes: 0, answers: 1, correct: 1 }]))
    expect(streak(days, '2026-03-02')).toEqual({ current: 3, best: 3, checkedIn: false })
    expect(streak(days, '2026-03-03').current).toBe(0)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('deleting data, and data saved passes validation', () => {
    const used = answer(tick(EMPTY, true, '2026-03-01'), 'x', false, '2026-03-01')
    expect(progressSchema.parse(used)).toEqual(used)
    expect(reduce(used, { type: 'reset' }, '2026-03-02')).toEqual(EMPTY)
    expect(() => actionSchema.parse({ type: 'prefs', patch: {} })).toThrow()
  })
  it('data from the previous version is still readable, nothing is lost', () => {
    const old = { ...EMPTY, learned: { alphabet: '2026-01-01' }, history: [{ date: '2026-01-01', kind: 'daily', label: 'q', correct: 1, total: 2 }], minutesPerDay: 40, startStage: 'start', voiceRate: 0.9 }
    const read = progressSchema.parse(old)
    expect(read.learned).toEqual(old.learned)
    expect(read.history[0]!.kind).toBe('practice')
    expect(read).not.toHaveProperty('minutesPerDay')
  })
})

describe('AI and study reminders', () => {
  const items = [{ card: 's|u-intro|I come from Vietnam.', en: 'I come from Vietnam.', vi: 'Tôi đến từ Việt Nam.' }]
  const good = [
    { ref: 0, type: 'choice', prompt: 'I come ___ Hue.', options: ['from', 'at', 'on'] },
    { ref: 0, type: 'listen', say: 'I come from Hue.', prompt: 'Người nói đến từ đâu?', options: ['Huế', 'Hà Nội', 'Đà Nẵng'] },
    { ref: 0, type: 'type', prompt: 'She ___ from Japan. (come)', accept: ['comes'] },
    { ref: 9, type: 'order', prompt: 'Tôi đến từ Huế', sentence: 'I come from Hue.' },
    { ref: 0, type: 'speak', prompt: 'Nói quê bạn', target: 'I come from Hue.', hint: 'Động từ chỉ nguồn gốc' }
  ]

  it('AI review set: drops bad questions, reattaches the right card, builds valid questions', () => {
    const bad = [{ ref: 0, type: 'choice', prompt: 'x', options: ['a', 'a', 'b'] }, { ref: 0, type: 'type', prompt: 'không có chỗ trống', accept: ['a'] }, { type: 'nope' }]
    const parsed = parseReview(JSON.stringify({ questions: [...good, ...bad] }), items)
    expect(parsed).toHaveLength(5)
    expect(parsed[0]!.card).toBe(items[0]!.card)
    expect(parsed[3]!.card).toBe('')
    expect(parsed[4]!.hint).toBe('Động từ chỉ nguồn gốc')
    const leaking = parseReview(JSON.stringify({ questions: good.map((q) => ({ ...q, hint: 'Đáp án là from, I come from Hue, comes' })) }), items)
    expect([leaking[0]!.hint, leaking[2]!.hint, leaking[3]!.hint, leaking[4]!.hint]).toEqual(['', '', '', ''])
    parsed.map((p) => aiQuestion(p, seeded(4))).forEach(sound)
    expect(() => parseReview(JSON.stringify({ questions: bad }), items)).toThrow('chưa đạt')
  })
  it("reads grading results and Globe's lines", () => {
    expect(parseGrade('```json\n{"level":"B1","summary":"ok","fixes":[],"improved":"x"}\n```')).toMatchObject({ level: 'B1', scores: [] })
    expect(() => parseGrade('xin lỗi')).toThrow('sai định dạng')
    expect(parseChat('{"reply":"Hi!","vi":"Chào!","correction":"không","mood":"lạ"}')).toEqual({ reply: 'Hi!', vi: 'Chào!', correction: null, mood: 'normal' })
  })
  it('the prepared sets match the template used to validate AI-written sets', () => {
    for (const [skill, sets] of [['reading', READING], ['listening', LISTENING], ['writing', WRITING_SETS], ['speaking', SPEAKING]] as const) {
      for (const set of sets) expect(paperSchema[skill].safeParse(set).error?.issues, set.id).toBeUndefined()
      expect(parsePaper(skill, JSON.stringify(sets[0]), 'ai-1')).toMatchObject({ id: 'ai-1', title: expect.stringContaining('AI soạn') })
    }
  })
  it('only reminds at the right times, when nothing was studied, once per slot', () => {
    const at = (h: number, m: number) => new Date(2026, 2, 1, h, m)
    expect(dueReminder(at(9, 0), false, '')).toBeNull()
    const noon = dueReminder(at(12, 35), false, '')!
    expect(noon).toBe('2026-03-01 12')
    expect(dueReminder(at(13, 0), false, noon)).toBeNull()
    expect(dueReminder(at(17, 0), false, '')).toBeNull()
    expect(dueReminder(at(20, 30), false, noon)).toBe('2026-03-01 20')
    expect(dueReminder(at(20, 30), true, '')).toBeNull()
  })
})

describe('path and chapters', () => {
  const chapters = LESSONS.filter((l) => l.frames)

  it('every lesson outside VOA sits in exactly one place on the path, going up from the letters', () => {
    expect(PATH.every(Boolean)).toBe(true)
    expect(unique(PATH.map((l) => l.id))).toBe(true)
    expect([...PATH.map((l) => l.id)].sort()).toEqual(LESSONS.filter((l) => !l.voa).map((l) => l.id).sort())
    expect(PATH[0]!.id).toBe('alphabet')
    const order = PATH.map((l) => l.id)
    for (const [before, after] of [['alphabet', 'c-spell-name'], ['calendar', 'c-date-today'], ['c-date-today', 'c-date-any'], ['c-address', 'c-guide'], ['c-build-1', 'c-school']] as const) {
      expect(order.indexOf(before), `${before} < ${after}`).toBeLessThan(order.indexOf(after))
    }
    expect(STAGES.map((s) => s.id)).toEqual([...new Set(TOPICS.map((t) => t.level))])
    expect(topicOf('c-class')?.id).toBe('school')
  })

  it('a new chapter has enough words, frames, examples, listening, reading, speaking, writing and no duplicate cards', () => {
    expect(chapters.length).toBeGreaterThanOrEqual(20)
    for (const c of chapters) {
      expect(c.words!.length, c.id).toBeGreaterThanOrEqual(8)
      expect(c.words!.every((w) => w.emoji && w.en && w.vi && w.ex), c.id).toBe(true)
      expect(unique(c.words!.map((w) => w.vi)), c.id).toBe(true)
      for (const frame of c.frames!) {
        expect(frame.en, c.id).toContain('___')
        expect(frame.vi, c.id).toContain('___')
        expect(frame.slots.every(([en, vi]) => en && vi), `${c.id} ${frame.en}`).toBe(true)
        expect(frame.slots.length).toBeGreaterThanOrEqual(4)
      }
      expect(unique(c.frames!.flatMap(variantsOf).map((v) => v.en)), c.id).toBe(true)
      expect(c.examples!.every(([en, vi]) => en && vi), c.id).toBe(true)
      for (const [say, ask, ...options] of c.listens!) {
        expect(say && ask, c.id).toBeTruthy()
        expect(unique(options), `${c.id} ${say}`).toBe(true)
        expect(options).toHaveLength(3)
      }
      for (const [stem, ...rest] of [...c.choices!, ...c.reading!.check]) expect(unique(rest.slice(0, 3) as string[]), `${c.id} ${stem}`).toBe(true)
      for (const [stem, answer] of c.fills!) expect(stem && answer, c.id).toBeTruthy()
      expect(c.talk!.length && c.writing!.task && c.writing!.model && c.goal, c.id).toBeTruthy()
    }
  })

  it('each chapter has enough practice: words and sentences are repeated in many ways', () => {
    for (const c of chapters) {
      const rng = seeded(c.id.length * 131)
      const drill = lessonDrill(c, rng, '2026-12-06')
      const all = [...drill.words, ...drill.sentences, ...drill.mixed]
      all.forEach(sound)
      expect(all.length, c.id).toBeGreaterThanOrEqual(55)
      const times = new Map<string, number>()
      for (const q of drill.words) if (q.kind !== 'match') times.set(q.card, (times.get(q.card) ?? 0) + 1)
      expect([...times.values()].filter((n) => n >= 3).length, c.id).toBeGreaterThanOrEqual(8)
      expect(unique(drill.words.map((q) => `${q.kind}|${q.prompt}|${q.say}`)), c.id).toBe(true)
      expect(all.filter((q) => q.kind === 'speak').length, c.id).toBeLessThanOrEqual(9)
      expect(chapterMinutes(c)).toBeGreaterThanOrEqual(15)
      expect(chapterMinutes(c)).toBeLessThanOrEqual(35)
    }
  })

  it('every lesson on the path can build its practice part and the material for the AI', () => {
    for (const lesson of LESSONS) {
      const drill = lessonDrill(lesson, seeded(77), '2026-12-06')
      for (const q of [...drill.words, ...drill.sentences, ...drill.mixed]) sound(q)
      for (const card of chapterCards(lesson)) expect(about(card)?.en, card).toBeTruthy()
      const material = practiceMaterial(lesson, seeded(5))
      if (material.length) expect(practiceInput.safeParse({ chapter: lesson.id, title: lesson.title, material, count: 10, level: 'x', known: [] }).success, lesson.id).toBe(true)
    }
  })

  it('word families and words drawn from lessons: members with different meanings, many ways to ask', () => {
    const intro = LESSONS.find((l) => l.id === 'c-personality')!
    const families = familiesOf(intro)
    expect(families.length).toBeGreaterThan(0)
    for (const members of families) expect(unique(members.map((m) => m.vi))).toBe(true)
    const card = cardsOf(intro).find((c) => c.startsWith('y|'))!
    expect(formsOf(card, seeded(9)).length).toBeGreaterThan(2)
    formsOf(card, seeded(9)).forEach(sound)
    expect(lessonWords(UNITS[3]!).length).toBeGreaterThan(3)
    expect(lessonWords(intro)).toEqual([])
  })

  it('real dates: weekday, month, spelling', () => {
    const [weekday, , month, whole, speak] = dateDrill('2026-12-06', seeded(2))
    expect(weekday).toMatchObject({ kind: 'choice', answer: 'Sunday' })
    expect(month).toMatchObject({ accept: ['December'] })
    for (const typed of ['6th December', 'December 6th', '6 december', 'the sixth of December']) expect(isRight(typed, (whole as { accept: string[] }).accept), typed).toBe(true)
    expect(isRight('7th December', (whole as { accept: string[] }).accept)).toBe(false)
    expect(speak).toMatchObject({ kind: 'speak', target: 'Today is Sunday, the sixth of December.' })
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 31].map(suffixed)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '31st'])
    expect(dateForms(1, 4)).toContain('May the first')
    for (let seed = 1; seed <= 60; seed++) dateDrill('2026-02-28', seeded(seed * 37)).forEach(sound)
  })

  it('the not-learned, learning and learned flags and the continue-studying chapter', () => {
    const [first, second] = PATH
    let state = reduce(EMPTY, { type: 'part', id: second!.id, part: 'Luyện từ', correct: 3, total: 10 }, '2026-03-01')
    expect([statusOf(state, first!.id), statusOf(state, second!.id)]).toEqual(['new', 'doing'])
    // Self-studying a later chapter does not shift the daily lesson.
    expect(dailyPicks(state)[0]?.id).toBe(first!.id)
    expect(chapterScore(state, second!.id)).toBeCloseTo(0.3)
    expect(shakyChapter(state)).toBeNull()
    state = reduce(state, { type: 'lesson', id: second!.id, done: true, cards: cardsOf(second!), minutes: 20 }, '2026-03-01')
    expect(statusOf(state, second!.id)).toBe('done')
    expect(shakyChapter(state)?.id).toBe(second!.id)
    expect(dailyPicks(state)[0]?.id).toBe(first!.id)
    // Redoing that part better changes the score to the latest attempt.
    state = reduce(state, { type: 'part', id: second!.id, part: 'Luyện từ', correct: 9, total: 10 }, '2026-03-02')
    expect(state.parts[second!.id]).toEqual(['Luyện từ'])
    expect(shakyChapter(state)).toBeNull()
    expect(actionSchema.safeParse({ type: 'part', id: second!.id, part: 'Viết' }).success).toBe(true)
    expect(progressSchema.safeParse(state).success).toBe(true)
  })

  it('learn new material: two small chapters from two lessons plus ten new words, tick each part, study more only when done', () => {
    const day = '2026-03-01'
    const mark = (state: Progress, id: string, done = true) => reduce(state, { type: 'lesson', id, done, cards: [], minutes: 8 }, day)
    let state = reduce(EMPTY, { type: 'session' }, day)
    const first = state.session!.chapters
    expect(first).toEqual(TOPICS.slice(0, 2).map((t) => t.chapters[0]!.id))
    expect(state.days).toEqual({})
    expect(plan(state, day)).toMatchObject({ started: true, ticked: 0, finished: false, lessonDone: false, withWords: true, wordsDone: false })
    state = mark(state, first[0]!)
    // If left half-done, reopening still gives exactly those three chapters.
    expect(reduce(state, { type: 'session' }, day)).toBe(state)
    expect(plan(state, day)).toMatchObject({ ticked: 1, finished: false })
    expect(plan(state, day).chapters.map((l) => l.id)).toEqual(first)
    state = mark(state, first[1]!)
    // If new words are not learned yet the session is not done, and no other chapter is arranged.
    expect(plan(state, day)).toMatchObject({ ticked: 2, finished: false })
    expect(reduce(state, { type: 'session' }, day)).toBe(state)
    state = reduce(state, { type: 'words', cards: nextWords(state.cards).map((w) => wordCard(w.w)) }, day)
    expect(plan(state, day)).toMatchObject({ wordsDone: true, finished: true, lessonDone: true, bonus: false })
    expect(state.days[day]!.daily).toEqual(first)
    // Study more: the next chapter of each lesson; today's lesson still counts as done.
    state = reduce(state, { type: 'session' }, day)
    expect(state.session).toMatchObject({ round: 2, chapters: TOPICS.slice(0, 2).map((t) => t.chapters[1]!.id) })
    expect(plan(state, day)).toMatchObject({ bonus: true, withWords: false, finished: false, lessonDone: true })
    expect(progressSchema.parse(state).session).toEqual(state.session)
    expect(actionSchema.safeParse({ type: 'session' }).success).toBe(true)
    // The next day it is rearranged from the chapters still missing.
    expect(plan(state, '2026-03-02')).toMatchObject({ started: false, lessonDone: false })
    expect(reduce(state, { type: 'session' }, '2026-03-02').session).toMatchObject({ date: '2026-03-02', round: 1 })
    expect(reduce(state, { type: 'reset' }, day).session).toBeNull()
    // Self-studying a chapter outside a session does not count as a daily lesson, and the path skips it.
    const own = mark(EMPTY, TOPICS[0]!.chapters[0]!.id)
    expect(own.days[day]!.daily).toBeUndefined()
    expect(dailyPicks(own)[0]!.id).toBe(TOPICS[0]!.chapters[1]!.id)
  })

  it('early stop: learned content keeps its tick, half-done content remembers its step and is studied first next time', () => {
    const day = '2026-03-01'
    let state = reduce(EMPTY, { type: 'session' }, day)
    const [a, b] = state.session!.chapters
    // After finishing the first piece: ticked at once and in the review schedule; the second piece has only reached step 4.
    state = reduce(state, { type: 'lesson', id: a!, done: true, cards: ['c|a1', 'c|a2'], minutes: 9 }, day)
    expect(state.cards['c|a1']).toMatchObject({ box: 0, due: addDays(day, 1) })
    state = reduce(state, { type: 'step', id: b!, at: 4 }, day)
    expect(state.steps).toEqual({ [b!]: 4 })
    expect(plan(state, day)).toMatchObject({ ticked: 1, finished: false })
    // The next day (without studying on): the half-done piece comes first, then the next chapter of the lesson just studied.
    const picks = dailyPicks(state).map((l) => l.id)
    expect(picks[0]).toBe(b)
    expect(picks).toHaveLength(2)
    expect(picks).not.toContain(a)
    const next = reduce(state, { type: 'session' }, '2026-03-02')
    expect(next.session).toMatchObject({ date: '2026-03-02', round: 1, chapters: picks })
    // Finishing a half-done piece clears its step; the new-words step is only kept within the day.
    let done = reduce(next, { type: 'lesson', id: b!, done: true, cards: [], minutes: 9 }, '2026-03-02')
    expect(done.steps).toEqual({})
    done = reduce(reduce(done, { type: 'step', id: 'words:2026-03-02', at: 3 }, '2026-03-02'), { type: 'step', id: b!, at: 2 }, '2026-03-03')
    expect(done.steps).toEqual({ [b!]: 2 })
    expect(reduce(done, { type: 'step', id: b!, at: 0 }, '2026-03-03').steps).toEqual({})
    expect(progressSchema.safeParse(state).success).toBe(true)
    expect(progressSchema.safeParse({ ...state, steps: undefined }).success).toBe(true)
    expect(actionSchema.safeParse({ type: 'step', id: b, at: 4 }).success).toBe(true)
  })

  it('word book and end of store: progress out of the total, then ten arbitrary words each day', () => {
    const day = '2026-03-01'
    expect(wordProgress({})).toMatchObject({ learned: 0, total: LEARNABLE.length, left: LEARNABLE.length })
    expect(wordProgress({}).academic.total).toBeGreaterThan(150)
    expect(wordProgress({}).common.total + wordProgress({}).academic.total).toBe(LEARNABLE.length)
    const state = reduce(EMPTY, { type: 'words', cards: nextWords({}).map((w) => wordCard(w.w)) }, day)
    expect(wordProgress(state.cards)).toMatchObject({ learned: 10, left: LEARNABLE.length - 10, strong: 0 })
    expect(wordsExhausted(state.cards)).toBe(false)
    // While new words remain it is always the unlearned words at the head of the list.
    expect(nextWords(state.cards).every((w) => !(wordCard(w.w) in state.cards))).toBe(true)
    // Whole store learned: ten arbitrary words, identical within one session, different between sessions, counted as learned for the day.
    const all = { ...state, cards: Object.fromEntries(LEARNABLE.map((w) => [wordCard(w.w), { box: 1, due: '2026-03-09' }])) }
    expect(wordsExhausted(all.cards)).toBe(true)
    const a = nextWords(all.cards, 10, '2026-03-02:1:0').map((w) => w.w)
    expect(a).toHaveLength(10)
    expect(new Set(a).size).toBe(10)
    expect(nextWords(all.cards, 10, '2026-03-02:1:0').map((w) => w.w)).toEqual(a)
    expect(nextWords(all.cards, 10, '2026-03-03:1:0').map((w) => w.w)).not.toEqual(a)
    const day2 = '2026-03-02'
    expect(plan(all, day2).wordsDone).toBe(false)
    const again = reduce(all, { type: 'words', cards: a.map(wordCard), review: true }, day2)
    expect(plan(again, day2).wordsDone).toBe(true)
    expect(again.days[day2]!.words).toBe(10)
    // Pressing the same round again does not count twice; learned words do not get their review schedule reset.
    expect(reduce(again, { type: 'words', cards: a.map(wordCard), review: true }, day2)).toBe(again)
    expect(again.cards[wordCard(a[0]!)]).toEqual(all.cards[wordCard(a[0]!)])
    // If only a few new words remain, take them all then top up with arbitrary words to make ten.
    const nearly = { ...all, cards: Object.fromEntries(Object.entries(all.cards).filter(([id]) => id !== wordCard(LEARNABLE[5]!.w) && id !== wordCard(LEARNABLE[9]!.w))) }
    const mix = nextWords(nearly.cards, 10, 'x')
    expect(mix.slice(0, 2).map((w) => w.w)).toEqual([LEARNABLE[5]!.w, LEARNABLE[9]!.w])
    expect(mix).toHaveLength(10)
  })

  it('going through the whole path: each session changes across many lessons, chapters in order, at the right level', () => {
    let state = EMPTY
    const minutes: number[] = []
    const seen: string[] = []
    for (let n = 0; n < 200; n++) {
      const picks = dailyPicks(state)
      if (!picks.length) break
      expect(new Set(picks.map((l) => topicOf(l.id)!.id)).size).toBe(picks.length)
      if (picks.length === 2) minutes.push(sessionMinutes(picks, true))
      for (const l of picks) state = { ...state, learned: { ...state.learned, [l.id]: '2026-03-01' } }
      seen.push(...picks.map((l) => l.id))
    }
    expect(unique(seen)).toBe(true)
    expect(seen).toHaveLength(PATH.length)
    for (const topic of TOPICS) expect(topic.chapters.map((c) => seen.indexOf(c.id))).toEqual(topic.chapters.map((c) => seen.indexOf(c.id)).sort((a, b) => a - b))
    expect(Math.min(...minutes)).toBeGreaterThanOrEqual(15)
    expect(Math.max(...minutes)).toBeLessThanOrEqual(30)
  })

  it('the short practice part of each chapter: short, changes question type, ends with matching', () => {
    for (const lesson of PATH) {
      const questions = quickDrill(lesson, seeded(lesson.id.length * 97), '2026-12-06')
      questions.forEach(sound)
      expect(questions.length, lesson.id).toBeLessThanOrEqual(17)
      expect(segmentMinutes(lesson), lesson.id).toBeLessThanOrEqual(10)
      if (lesson.frames) {
        expect(questions.length, lesson.id).toBeGreaterThanOrEqual(12)
        expect(questions.at(-1)!.kind, lesson.id).toBe('match')
        expect(new Set(questions.map((q) => q.kind)).size, lesson.id).toBeGreaterThanOrEqual(3)
      }
    }
    const same = quickDrill(PATH.find((l) => l.id === 'c-age')!, seeded(3))
    expect(vary(same.slice(0, -1))).toHaveLength(same.length - 1)
    const mix = mixDrill(PATH.slice(0, 3), [], seeded(11))
    mix.forEach(sound)
    expect(mix).toHaveLength(10)
    expect(new Set(mix.map((q) => (q.kind === 'match' ? '' : q.card.split('|')[1]))).size).toBe(3)
  })

  it('review checks learned words every day, even when the review book is full of lessons', () => {
    let state = PATH.slice(0, 8).reduce((s, l) => reduce(s, { type: 'lesson', id: l.id, done: true, cards: chapterCards(l), minutes: 8 }, '2026-03-01'), EMPTY)
    state = reduce(state, { type: 'words', cards: nextWords(state.cards).map((w) => wordCard(w.w)) }, '2026-03-01')
    for (let seed = 1; seed <= 10; seed++) {
      const review = buildReview(state, '2026-03-02', [], seeded(seed * 13))
      expect(review.questions).toHaveLength(tierOf(state).size)
      expect(review.questions.filter((q) => q.kind !== 'match' && q.card.startsWith('v|')).length).toBeGreaterThanOrEqual(9)
    }
    const only = reduce(EMPTY, { type: 'words', cards: nextWords({}).map((w) => wordCard(w.w)) }, '2026-03-01')
    const review = buildReview(only, '2026-03-02', [], seeded(4))
    review.questions.forEach(sound)
    expect(review.questions.length).toBeGreaterThanOrEqual(20)
  })

  it('Teacher Globe praises when right, teases gently then encourages when wrong', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const wrong = reaction({ ok: false, combo: 0, answer: 'I am fine.' }, seeded(seed))
      expect(wrong.text).toContain('Đáp án là [[I am fine.]].')
      expect(wrong.text.split(/[.!?]\s/).length).toBeGreaterThanOrEqual(3)
      expect(reaction({ ok: true, combo: 1, answer: '' }, seeded(seed)).text.length).toBeLessThan(80)
    }
    expect(reaction({ ok: false, combo: 0, answer: '' }, seeded(3)).text).not.toContain('Đáp án')
  })

  it('a long repeating review: studying one chapter already gives over forty distinct questions', () => {
    const lesson = PATH.find((l) => l.id === 'c-intro-full')!
    const state = reduce(EMPTY, { type: 'lesson', id: lesson.id, done: true, cards: chapterCards(lesson), minutes: 25 }, '2026-03-01')
    for (let seed = 1; seed <= 10; seed++) {
      const review = buildReview(state, '2026-03-02', [], seeded(seed * 61))
      review.questions.forEach(sound)
      expect(review.questions).toHaveLength(tierOf(state).size)
      expect(review.minutes).toBeGreaterThanOrEqual(15)
      expect(unique(review.questions.flatMap((q) => (q.kind === 'match' ? [] : q.kind === 'order' ? q.answer : `${q.kind}|${q.prompt}|${q.say}`)))).toBe(true)
      const cards = review.questions.map((q) => (q.kind === 'match' ? '' : q.card))
      expect(cards.length - new Set(cards).size).toBeGreaterThan(5)
      // Splits into short rounds, one type per round, two consecutive rounds differ in type, with a matching game.
      const ends = [...review.rounds.slice(1), review.questions.length]
      review.rounds.forEach((from, i) => {
        const round = review.questions.slice(from, ends[i])
        expect(round.length).toBeLessThanOrEqual(ROUND_SIZE)
        expect(new Set(round.map(partOf)).size).toBe(1)
        if (i && i < 4) expect(partOf(round[0]!)).not.toBe(partOf(review.questions[from - 1]!))
      })
      expect(review.rounds.length).toBeGreaterThanOrEqual(4)
      expect(review.questions.some((q) => q.kind === 'match')).toBe(true)
      expect(cards.filter((c) => /^[wvy]\|/.test(c)).length).toBeGreaterThan(12)
      expect(review.questions.filter((q) => q.kind === 'speak').length).toBeLessThanOrEqual(6)
    }
  })
})

describe('step-by-step study and word games', () => {
  it('every chapter on the path has short study steps, clear tasks, no graded questions', () => {
    for (const lesson of PATH) {
      const plan = guidePlan(lesson)
      expect(plan.length, lesson.id).toBeGreaterThanOrEqual(4)
      expect(plan.length, lesson.id).toBeLessThanOrEqual(15)
      expect(plan[0]!.show.kind, lesson.id).toBe('intro')
      expect(plan.at(-1)!.show.kind, lesson.id).toBe(plan.some((s) => s.show.kind === 'recap') ? 'recap' : plan.at(-1)!.show.kind)
      for (const step of plan) {
        expect(step.todo.length, `${lesson.id}: ${step.title}`).toBeGreaterThan(20)
        expect(step.todo, lesson.id).not.toMatch(/Chọn đáp án|Chấm điểm/)
      }
      expect(guideMinutes(lesson), lesson.id).toBeGreaterThanOrEqual(2)
      expect(guideMinutes(lesson), lesson.id).toBeLessThanOrEqual(8)
    }
  })

  it('alphabet: view the chart group by group then spell your own name', () => {
    const plan = guidePlan(PATH.find((l) => l.id === 'alphabet')!)
    const kinds = plan.map((s) => s.show.kind)
    expect(kinds.filter((k) => k === 'rows')).toHaveLength(3)
    expect(kinds.indexOf('rows')).toBeLessThan(kinds.indexOf('try'))
    const first = plan.find((s) => s.show.kind === 'try')!
    expect(first.show.kind === 'try' && first.show.prompt).toContain('tên của bạn')
    expect(plan.every((s) => s.show.kind !== 'rows' || s.show.rows.length <= 9)).toBe(true)
  })

  it('speaking prompts have model text and attach only to real lessons', () => {
    for (const [id, tries] of Object.entries(TRIES)) {
      expect(PATH.some((l) => l.id === id), id).toBe(true)
      for (const [prompt, sample] of tries) {
        expect(prompt.length, id).toBeGreaterThan(10)
        expect(sample.length, id).toBeGreaterThan(2)
      }
    }
  })

  it('word games: fill in missing letters and arrange letters, the answer is always the base word', () => {
    const rng = seeded(11)
    for (let i = 0; i < 40; i++) {
      const word = 'banana'
      const text = blanked(word, rng)
      const letters = text.split(' ')
      expect(letters).toHaveLength(word.length)
      expect(letters.filter((c) => c === '_').length).toBeGreaterThanOrEqual(2)
      expect(letters[0]).toBe('b')
      expect(letters.at(-1)).toBe('a')
    }
    const games = LEARNABLE.slice(0, 300).flatMap((w) => formsOf(wordCard(w.w), seeded(5))).filter((q) => q.kind === 'order' && q.prompt.startsWith('Xếp chữ cái'))
    expect(games.length).toBeGreaterThan(100)
    for (const q of games) {
      if (q.kind !== 'order') continue
      expect([...q.words].sort().join(''), q.prompt).toBe(q.answer.split(' ').sort().join(''))
      expect(q.words.join(' ')).not.toBe(q.answer)
    }
    const fills = LEARNABLE.slice(0, 300).flatMap((w) => formsOf(wordCard(w.w), seeded(6))).filter((q) => q.kind === 'type' && q.prompt.startsWith('Điền chữ còn thiếu'))
    expect(fills.length).toBeGreaterThan(100)
    expect(fills.every((q) => q.kind === 'type' && /^[a-z]+$/i.test(q.accept[0]!) && q.prompt.includes('_'))).toBe(true)
  })

  it('a review session has both word games and multiple choice', () => {
    let state: Progress = EMPTY
    state = reduce(state, { type: 'words', cards: nextWords({}, 30).map((w) => wordCard(w.w)) }, '2026-03-01')
    state = PATH.slice(0, 6).reduce((s, l) => reduce(s, { type: 'lesson', id: l.id, done: true, cards: chapterCards(l), minutes: 8 }, '2026-03-01'), state)
    let games = 0
    for (let seed = 1; seed <= 8; seed++) {
      const review = buildReview(state, '2026-03-04', [], seeded(seed))
      games += review.questions.filter((q) => (q.kind === 'order' && q.prompt.startsWith('Xếp chữ cái')) || (q.kind === 'type' && q.prompt.startsWith('Điền chữ còn thiếu'))).length
      expect(review.questions.some((q) => q.kind === 'choice')).toBe(true)
    }
    expect(games).toBeGreaterThan(8)
  })
})
