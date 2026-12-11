/** A character's expression: brows, eyes and mouth bent by emotion, plus effects (tears, hearts, sweat). Meme faces draw everything themselves. */
import { useId, type ReactNode } from 'react'
import type { Actor, Look } from '../shared/types'
import { Brows, CalmMouth, Eye, Nose } from './faceParts'
import { INK, line } from './ink'

const BROWS: Record<Actor['face'], string> = {
  'normal': 'M-25 -150Q-17 -154 -9 -151M25 -150Q17 -154 9 -151',
  happy: 'M-25 -150Q-17 -157 -9 -152M25 -150Q17 -157 9 -152',
  scared: 'M-26 -149Q-18 -153 -9 -158M26 -149Q18 -153 9 -158',
  sad: 'M-26 -148L-9 -156M26 -148L9 -156',
  cry: 'M-26 -148L-9 -156M26 -148L9 -156',
  angry: 'M-27 -156L-8 -145M27 -156L8 -145',
  cool: 'M-27 -150L-8 -145M27 -152L8 -147',
  'surprised': 'M-25 -155Q-17 -162 -9 -156M25 -155Q17 -162 9 -156',
  closed: 'M-25 -149Q-17 -153 -9 -150M25 -149Q17 -153 9 -150',
  pain: 'M-26 -152L-9 -147M26 -152L9 -147',
  'laugh': 'M-25 -150Q-17 -158 -9 -153M25 -150Q17 -158 9 -153',
  'sob': 'M-26 -146L-9 -158M26 -146L9 -158',
  dizzy: 'M-26 -152Q-18 -156 -9 -149M26 -149Q18 -156 9 -152',
  love: 'M-25 -153Q-17 -159 -9 -154M25 -153Q17 -159 9 -154',
  'shy': 'M-26 -149L-9 -154M26 -149L9 -154',
  'sleepy': 'M-25 -147Q-17 -150 -9 -148M25 -147Q17 -150 9 -148',
  'wink': 'M-25 -150Q-17 -156 -9 -152M25 -148Q17 -150 9 -148',
  'tongue': 'M-25 -150Q-17 -156 -9 -152M25 -150Q17 -156 9 -152',
  'doubt': 'M-26 -146L-8 -147M26 -158Q17 -162 9 -153',
  blank: 'M-25 -150h16M9 -150h16',
  'pleading': 'M-26 -149Q-18 -156 -9 -157M26 -149Q18 -156 9 -157',
  'sly': 'M-27 -155Q-18 -150 -8 -145M27 -155Q18 -150 8 -145',
  // The meme face draws its own eyebrows.
  'meme-smirk': '', 'meme-snicker': '', 'meme-disgust': '', 'meme-puzzled': '', 'meme-dazed': '',
  'furious': 'M-30 -161L-6 -143M30 -161L6 -143',
  'hatred': 'M-30 -152L-5 -141M30 -152L5 -141M-3 -150l2 7M4 -150l-2 7',
  'scornful': 'M-26 -149h17M26 -159Q17 -164 9 -154',
  'fierce': 'M-29 -158L-7 -147M29 -158L7 -147',
  'despair': 'M-26 -146Q-18 -148 -9 -155M26 -146Q18 -148 9 -155',
  'gritted': 'M-28 -154L-8 -146M28 -154L8 -146'
}
const MOUTHS: Record<Actor['face'], string> = {
  'normal': 'M-5 -115Q0 -111 5 -115',
  happy: 'M-11 -119Q0 -117 11 -119Q8 -105 0 -105Q-8 -105 -11 -119Z',
  scared: 'M-7 -110Q-6 -119 0 -119Q6 -119 7 -110Q3 -112 0 -110Q-3 -112 -7 -110Z',
  sad: 'M-6 -111Q0 -117 6 -111',
  cry: 'M-8 -108Q-5 -118 0 -118Q5 -118 8 -108Q0 -112 -8 -108Z',
  angry: 'M-9 -110Q0 -120 9 -110Q0 -112 -9 -110Z',
  cool: 'M-6 -113Q2 -112 9 -118',
  'surprised': 'M0 -119C7 -119 7 -107 0 -107C-7 -107 -7 -119 0 -119Z',
  closed: 'M-4 -113h8',
  pain: 'M-8 -111l4 -4l4 4l4 -4l4 4',
  'laugh': 'M-14 -120Q0 -118 14 -120Q11 -101 0 -101Q-11 -101 -14 -120Z',
  'sob': 'M-12 -105Q-10 -121 0 -121Q10 -121 12 -105Q0 -110 -12 -105Z',
  dizzy: 'M-9 -112q4.5 -6 9 0t9 0',
  love: 'M-10 -118Q0 -116 10 -118Q7 -107 0 -107Q-7 -107 -10 -118Z',
  'shy': 'M-4 -113q4 -3 8 0',
  'sleepy': 'M0 -116C4 -116 4 -109 0 -109C-4 -109 -4 -116 0 -116Z',
  'wink': 'M-9 -118Q0 -106 11 -119',
  'tongue': 'M-11 -117Q0 -112 11 -117',
  'doubt': 'M-7 -112L8 -115',
  blank: 'M-8 -113h16',
  'pleading': 'M-5 -112q5 -4 10 0',
  'sly': 'M-14 -121Q0 -101 14 -121Q0 -112 -14 -121Z',
  'meme-smirk': '', 'meme-snicker': '', 'meme-disgust': '', 'meme-puzzled': '', 'meme-dazed': '',
  'furious': 'M-14 -104Q-12 -122 0 -121Q12 -122 14 -104Q0 -111 -14 -104Z',
  'hatred': 'M-12 -108Q0 -118 12 -108L9 -107Q0 -111 -9 -107Z',
  'scornful': 'M-8 -111Q2 -112 10 -118M10 -118q3 0 3 3',
  'fierce': 'M-10 -117Q0 -115 10 -117Q7 -107 0 -107Q-7 -107 -10 -117Z',
  'despair': 'M-7 -108Q0 -116 7 -108',
  'gritted': 'M-12 -117H12Q13 -108 8 -108H-8Q-13 -108 -12 -117Z'
}
/** Eyes closed by emotion. */
const SHUT: Partial<Record<Actor['face'], string>> = {
  happy: 'M-26 -132Q-17 -143 -8 -132M8 -132Q17 -143 26 -132',
  'laugh': 'M-26 -132Q-17 -145 -8 -132M8 -132Q17 -145 26 -132',
  closed: 'M-26 -134Q-17 -127 -8 -134M8 -134Q17 -127 26 -134',
  'sleepy': 'M-26 -133h18M8 -133h18',
  pain: 'M-26 -140L-10 -133L-26 -127M26 -140L10 -133L26 -127',
  'sob': 'M-26 -140L-10 -133L-26 -127M26 -140L10 -133L26 -127',
  dizzy: 'M-24 -140l14 14M-10 -140l-14 14M10 -140l14 14M24 -140l-14 14',
  'tongue': 'M-26 -132Q-17 -143 -8 -132M8 -132Q17 -143 26 -132',
  'despair': 'M-26 -135Q-17 -129 -8 -135M8 -135Q17 -129 26 -135',
  'scornful': 'M-27 -134h20M7 -134h20M-19 -134q3 5 7 0M15 -134q3 5 7 0'
}
const HEART = 'M0 7C-14 -2 -10 -13 -4 -10Q0 -8 0 -5Q0 -8 4 -10C10 -13 14 -2 0 7Z'


/** A meme-style eye: heavy upper lid, a side-glancing iris, eye-bag creases below. */
const memeEye = (x: number, open: number, look: number) => (
  <g transform={`translate(${x} -133)`}>
    <path d={`M-11 0Q0 ${-open * 1.5} 11 -1Q0 ${open} -11 0Z`} fill="#fff" {...line} strokeWidth={1.6} />
    <ellipse cx={look} rx={3.6} ry={Math.min(3.6, open * 0.7)} fill="#120a16" />
    <path d={`M-13 0Q0 ${-open * 1.7} 13 -2M-8 ${open * 0.7 + 3}Q0 ${open * 0.7 + 6} 9 ${open * 0.7 + 2}`} fill="none" {...line} strokeWidth={2.2} />
  </g>
)
const NOSTRILS = 'M-3 -134Q-3 -126 -9 -121Q-9 -116 -3 -119Q0 -116 3 -119Q9 -116 9 -121Q3 -126 3 -134'
const MEME: Partial<Record<Actor['face'], ReactNode>> = {
  'meme-smirk': (
    <>
      {memeEye(-17, 4.5, 5)}{memeEye(17, 4.5, 5)}
      <path d="M-30 -146Q-18 -150 -6 -141M30 -151Q18 -155 6 -141" fill="none" {...line} strokeWidth={3} />
      <path d="M-18 -116Q-2 -104 20 -120M-18 -116Q0 -112 20 -120M-21 -121q-1 5 4 8M23 -125q1 6 -5 9" fill="none" {...line} strokeWidth={2} />
    </>
  ),
  'meme-snicker': (
    <>
      {memeEye(-17, 3.5, 2)}{memeEye(17, 5, -2)}
      <path d="M-29 -143Q-18 -147 -7 -156M29 -143Q18 -147 7 -156M-3 -154q2 4 0 8M4 -154q-2 4 0 8" fill="none" {...line} strokeWidth={2.4} />
      <path d="M-17 -118Q0 -122 17 -118Q14 -100 0 -100Q-14 -100 -17 -118Z" fill="#5e1c2e" {...line} />
      <path d="M-15 -117Q0 -120 15 -117L13 -112Q0 -115 -13 -112Z" fill="#fff" {...line} strokeWidth={1.2} />
      <path d="M-20 -126Q-27 -118 -22 -108M20 -126Q27 -118 22 -108" fill="none" {...line} strokeWidth={1.4} />
    </>
  ),
  'meme-disgust': (
    <>
      {memeEye(-17, 4, 4)}{memeEye(17, 6, 4)}
      <path d="M-29 -146Q-18 -148 -7 -151M29 -156Q18 -158 7 -147" fill="none" {...line} strokeWidth={2.8} />
      <path d="M-13 -108Q-8 -119 2 -118Q11 -117 13 -111Q0 -112 -13 -108Z" fill="#5e1c2e" {...line} />
      <path d="M-9 -113Q0 -118 8 -114" fill="none" stroke="#fff" strokeWidth={2.4} />
      <path d="M-8 -103q8 3 15 0" fill="none" {...line} strokeWidth={1.4} />
    </>
  ),
  'meme-puzzled': (
    <>
      {memeEye(-17, 2.5, 3)}{memeEye(17, 9, -1)}
      <path d="M-30 -149L-6 -141M29 -154Q18 -162 7 -148M6 -145q4 -3 8 -2" fill="none" {...line} strokeWidth={3} />
      <path d="M-11 -108Q-6 -118 3 -117Q11 -115 10 -108Q0 -113 -11 -108Z" fill="#5e1c2e" {...line} />
    </>
  ),
  'meme-dazed': (
    <>
      {memeEye(-17, 6, -4)}{memeEye(17, 6, 5)}
      <path d="M-28 -148Q-18 -157 -8 -151M28 -144Q18 -150 8 -147" fill="none" {...line} strokeWidth={2.4} />
      <path d="M-10 -117Q0 -122 11 -115Q10 -101 0 -102Q-10 -104 -10 -117Z" fill="#5e1c2e" {...line} />
      <path d="M-5 -106Q1 -111 7 -106Q4 -96 -1 -97Q-5 -99 -5 -106Z" fill="#ff8f9f" {...line} strokeWidth={1.4} />
    </>
  )
}

export function Face({ face, look }: { face: Actor['face']; look: Look }) {
  const id = `eye${useId().replace(/\W/g, '')}`
  const calm = face === 'normal'
  const open = ['happy', 'scared', 'cry', 'angry', 'surprised', 'laugh', 'sob', 'love', 'sleepy', 'sly', 'furious', 'hatred', 'fierce'].includes(face)
  const rosy = face === 'shy' ? 0.8 : face === 'happy' || face === 'laugh' || face === 'love' ? 0.5 : 0.28
  if (MEME[face]) {
    return (
      <g>
        <g fill="#ff7d8e" opacity={0.35}><circle cx={-27} cy={-118} r={6} /><circle cx={27} cy={-118} r={6} /></g>
        <path d={NOSTRILS} fill="none" {...line} strokeWidth={1.6} />
        {MEME[face]}
      </g>
    )
  }
  return (
    <g>
      {/* A thick beard covers the cheeks, so no blush. */}
      {(look.blush !== 'off' || face === 'shy') && look.beard !== 'chinstrap' && look.beard !== 'long' && <g fill="#ff7d8e" opacity={rosy}><ellipse cx={-24} cy={-119} rx={7.5} ry={4} /><ellipse cx={24} cy={-119} rx={7.5} ry={4} /></g>}
      {face === 'love' ? (
        <g fill="#ff4d6d" {...line} strokeWidth={1.6}><path d={HEART} transform="translate(-17 -133)" /><path d={HEART} transform="translate(17 -133)" /></g>
      ) : face === 'blank' ? (
        <g fill={INK}><circle cx={-17} cy={-133} r={3} /><circle cx={17} cy={-133} r={3} /></g>
      ) : face === 'wink' ? (
        <><g className="dm-blink"><Eye x={-17} face={face} look={look} id={id} /></g><path d="M8 -132Q17 -142 26 -132" fill="none" {...line} strokeWidth={3} /></>
      ) : SHUT[face] ? (
        <path d={SHUT[face]} fill="none" {...line} strokeWidth={3} />
      ) : (
        <g className="dm-blink"><Eye x={-17} face={face} look={look} id={id} /><Eye x={17} face={face} look={look} id={id} /></g>
      )}
      <Brows face={face} look={look} shape={BROWS[face]} />
      <Nose look={look} />
      {calm ? <CalmMouth look={look} /> : <path d={MOUTHS[face]} fill={face === 'gritted' ? '#fff' : open ? '#8a2f45' : 'none'} {...line} strokeWidth={1.9} />}
      {face === 'happy' && <path d="M-6 -108Q0 -113 6 -108Q0 -104 -6 -108Z" fill="#ff8f9f" />}
      {face === 'scared' && <path d="M31 -158q8 12 0 15q-8 -3 0 -15z" fill="#aee3ff" {...line} strokeWidth={1.4} />}
      {face === 'cry' && <path d="M-25 -124q-6 12 0 14q6 -2 0 -14zM25 -124q-6 12 0 14q6 -2 0 -14z" fill="#9fdcff" {...line} strokeWidth={1.2} />}
      {face === 'sob' && <path d="M-24 -128q-9 20 -4 32q6 2 7 -2q-4 -14 3 -29zM24 -128q9 20 4 32q-6 2 -7 -2q4 -14 -3 -29z" fill="#9fdcff" {...line} strokeWidth={1.2} />}
      {face === 'laugh' && <path d="M-9 -106Q0 -113 9 -106Q0 -101 -9 -106Z" fill="#ff8f9f" />}
      {face === 'sleepy' && <path d="M40 -172h10l-10 11h10M54 -190h7l-7 8h7" fill="none" stroke="#4a63c8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
      {face === 'furious' && <><path d="M-36 -150C-36 -189 36 -189 36 -150Q0 -140 -36 -150Z" fill="#e5484d" opacity={0.35} /><path d="M22 -172l6 6l6 -6M36 -160l-6 -6l-6 6M-52 -170q-8 -8 0 -14q-2 8 6 9M52 -176q8 -8 0 -14q2 8 -6 9" fill="none" stroke="#e5484d" strokeWidth={3} strokeLinecap="round" /></>}
      {face === 'hatred' && <><path d="M-35 -152Q0 -168 35 -152L33 -134Q0 -150 -33 -134Z" fill="#2a1040" opacity={0.45} /><g fill="#ff2d3d"><circle cx={-16} cy={-132} r={2.4} /><circle cx={16} cy={-132} r={2.4} /></g></>}
      {face === 'fierce' && <g fill="#ff7a1a" stroke="#c43b00" strokeWidth={1}><path d="M-17 -125c-8 -2 -7 -10 -3 -14q0 5 3 5q-1 -6 4 -10q-1 6 3 9q4 8 -7 10zM17 -125c-8 -2 -7 -10 -3 -14q0 5 3 5q-1 -6 4 -10q-1 6 3 9q4 8 -7 10z" /></g>}
      {face === 'despair' && <path d="M-30 -172v14M-23 -175v18M-16 -176v14" stroke="#5b6fb5" strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />}
      {face === 'gritted' && <><path d="M-12 -112.5H12M-6 -117v9M0 -117v9M6 -117v9" stroke={INK} strokeWidth={1.2} /><path d="M31 -158q8 12 0 15q-8 -3 0 -15z" fill="#aee3ff" {...line} strokeWidth={1.4} /></>}
      {face === 'tongue' && <path d="M-6 -114Q-7 -101 0 -101Q7 -101 6 -114ZM0 -113v7" fill="#ff8f9f" {...line} strokeWidth={1.5} />}
      {face === 'pleading' && <g fill="#fff"><circle cx={-20} cy={-130} r={3.4} /><circle cx={14} cy={-130} r={3.4} /><circle cx={-12} cy={-138} r={2} /><circle cx={22} cy={-138} r={2} /></g>}
      {face === 'doubt' && <path d="M-27 -139h20M7 -139h20" stroke={look.skin} strokeWidth={7} />}
      {face === 'angry' && <path d="M24 -170l5 5l5 -5M34 -160l-5 -5l-5 5" fill="none" stroke="#e5484d" strokeWidth={2.6} strokeLinecap="round" />}
    </g>
  )
}
