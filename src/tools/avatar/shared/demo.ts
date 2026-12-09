import { characterName, EXPRESSIONS, type AvatarSettings, type Expression, type Rule } from './types'

export interface DemoStep {
  caption: string
  /** The line the character reads aloud; empty is a silent stretch. */
  say: string
  /** Fake voice: silent, normal speech, or exceeding a rule's mark. */
  voice: 'silent' | 'talk' | Rule
  /** Forces an expression; if none, react to thresholds as in real use. */
  face?: Expression
}

export const faceLabel = (face: Expression) => EXPRESSIONS.find((e) => e.id === face)!.label
export const ordered = (rules: Rule[]) => [...rules].sort((a, b) => a.at - b.at)

const LINES = ['Hôm nay vui quá đi mất!', 'Trời ơi, không thể tin được!', 'Cái này hay thiệt đó nha!', 'Mọi người ơi, nhìn nè!', 'Quá đã luôn!', 'Tuyệt vời ông mặt trời!']
const TOUR: Record<Expression, string> = {
  normal: 'Đây là lúc mình bình thường.', happy: 'Còn đây là lúc mình vui.', angry: 'Đừng chọc mình giận nha.', surprised: 'Ủa, thiệt hả?',
  sad: 'Hơi buồn một chút.', wink: 'Nháy mắt cái nè.', love: 'Thích quá đi.', sleepy: 'Mình buồn ngủ rồi.'
}

/** Preview script built from exactly the marks currently set. */
export function buildDemo({ character, rules, idleAfter, idleFace }: AvatarSettings): DemoStep[] {
  return [
    { caption: 'Im lặng', say: '', voice: 'silent' },
    { caption: 'Nói bình thường', say: `Xin chào, mình là ${characterName(character)} đây.`, voice: 'talk' },
    ...ordered(rules).map((rule, i): DemoStep => ({ caption: `Vượt mốc ${i + 1}: ${faceLabel(rule.face)}`, say: LINES[i % LINES.length]!, voice: rule })),
    ...(idleAfter ? [{ caption: `Im lặng quá ${idleAfter} giây: ${faceLabel(idleFace)}`, say: '', voice: 'silent', face: idleFace } as DemoStep] : []),
    ...EXPRESSIONS.map((e): DemoStep => ({ caption: `Biểu cảm ${e.label}`, say: TOUR[e.id], voice: 'talk', face: e.id }))
  ]
}
