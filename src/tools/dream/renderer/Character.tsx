/**
 * Nhân vật chibi: cao 200 đơn vị, gốc ở giữa hai bàn chân. Tô kiểu hoạt hình: màu nền, mảng tối, ánh sáng,
 * viền mảnh. Tay chân dựng từ các khớp nên đổi dáng không cần vẽ lại.
 */
import type { Actor, Look } from '../shared/types'

type P = [number, number]
type Pose = Actor['pose']

const INK = '#2a1c2e'
const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Pha màu: `amount` âm là tối đi (ngả tím), dương là sáng lên. */
export function tint(color: string, amount: number) {
  const target = amount < 0 ? [45, 20, 70] : [255, 250, 240]
  const t = Math.abs(amount)
  return `#${[0, 1, 2].map((i) => Math.round(parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) * (1 - t) + target[i]! * t).toString(16).padStart(2, '0')).join('')}`
}

/** Đường bao một đoạn tay hay chân qua các khớp, to dần hoặc nhỏ dần theo `widths`. */
function tube(joints: P[], widths: number[]) {
  const left: P[] = []
  const right: P[] = []
  joints.forEach((point, i) => {
    const from = joints[Math.max(0, i - 1)]!
    const to = joints[Math.min(joints.length - 1, i + 1)]!
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const [nx, ny] = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length]
    left.push([point[0] + (nx * widths[i]!) / 2, point[1] + (ny * widths[i]!) / 2])
    right.unshift([point[0] - (nx * widths[i]!) / 2, point[1] - (ny * widths[i]!) / 2])
  })
  const r = (w: number) => w / 2
  return `M${left.join('L')}A${r(widths.at(-1)!)} ${r(widths.at(-1)!)} 0 0 0 ${right[0]}L${right.slice(1).join('L')}A${r(widths[0]!)} ${r(widths[0]!)} 0 0 0 ${left[0]}Z`
}
const between = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** [khuỷu, bàn tay] của tay trái và tay phải. */
const ARMS: Record<Pose, [[P, P], [P, P]]> = {
  dung: [[[-27, -80], [-28, -60]], [[27, -80], [28, -60]]],
  ngoi: [[[-27, -76], [-13, -62]], [[27, -76], [13, -62]]],
  nam: [[[-27, -80], [-30, -60]], [[27, -80], [30, -60]]],
  chay: [[[-35, -84], [-29, -66]], [[33, -77], [45, -95]]],
  bay: [[[-36, -98], [-55, -112]], [[36, -98], [55, -112]]],
  nga: [[[-33, -112], [-44, -134]], [[37, -94], [56, -106]]],
  chi: [[[-27, -80], [-28, -60]], [[38, -101], [58, -119]]],
  'vay-tay': [[[-27, -80], [-28, -60]], [[39, -92], [43, -119]]]
}
/** [đầu gối, cổ chân] của chân trái và chân phải. */
const STAND: [[P, P], [P, P]] = [[[-11, -35], [-13, -10]], [[11, -35], [13, -10]]]
const LEGS: Record<Pose, [[P, P], [P, P]]> = {
  dung: STAND, nam: STAND, chi: STAND, 'vay-tay': STAND,
  ngoi: [[[-29, -43], [-27, -12]], [[29, -43], [27, -12]]],
  chay: [[[-27, -40], [-47, -31]], [[21, -37], [19, -10]]],
  bay: [[[-15, -35], [-30, -20]], [[8, -35], [-3, -13]]],
  nga: [[[-22, -39], [-33, -19]], [[26, -45], [33, -20]]]
}
/** Xoay cả người quanh giữa thân; "nam" đặt giữa thân đúng vào (x, y). */
const TILT: Partial<Record<Pose, string>> = { ngoi: 'translate(0 14)', nam: 'rotate(-90) translate(0 88)', chay: 'rotate(11 0 -55)', bay: 'rotate(15 0 -90)', nga: 'rotate(140 0 -95)' }

const LONG_SLEEVE: Look['top'][] = ['khoac', 'hoodie', 'ao-choang', 'so-mi', 'han-quoc', 'vest', 'the-thao', 'cardigan']
/** Đồ mặc váy: để chân trần, đi giày bệt. */
const SKIRTS: Look['top'][] = ['vay', 'chan-vay', 'cardigan']

function Hand({ at, from, skin }: { at: P; from: P; skin: string }) {
  const angle = (Math.atan2(at[1] - from[1], at[0] - from[0]) * 180) / Math.PI
  return (
    <g transform={`translate(${at}) rotate(${angle})`}>
      <path d="M-3 -4.5C3 -7 9 -4 9 0.5C9 5 3 6.5 -3 4.5Z" fill={skin} {...line} strokeWidth={1.7} />
      <path d="M0 -4.5Q2 -9 5 -8Q6 -5 3 -3.5" fill={skin} {...line} strokeWidth={1.5} />
    </g>
  )
}

function Arm({ side, elbow, hand, look, pointing }: { side: -1 | 1; elbow: P; hand: P; look: Look; pointing?: boolean }) {
  const shoulder: P = [side * 15, -96]
  const longSleeve = LONG_SLEEVE.includes(look.top)
  const color = look.top === 'han-quoc' ? '#f6f3ee' : look.topColor
  const cuff = longSleeve ? between(elbow, hand, 0.72) : between(shoulder, elbow, 0.8)
  const sleeve = longSleeve ? tube([shoulder, elbow, cuff], [13, 11, look.top === 'ao-choang' ? 15 : 10]) : tube([shoulder, cuff], [13, 11.5])
  return (
    <g>
      <path d={tube([shoulder, elbow, hand], [9, 8, 6.5])} fill={look.skin} {...line} />
      <Hand at={hand} from={elbow} skin={look.skin} />
      {pointing && <path d={tube([hand, between(elbow, hand, 1.55)], [4.5, 3.5])} fill={look.skin} {...line} strokeWidth={1.5} />}
      {look.top !== 'vay' && <path d={sleeve} fill={color} {...line} />}
      {look.top === 'the-thao' && <path d={`M${shoulder}L${elbow}L${cuff}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      {look.top === 'vay' && <ellipse cx={side * 18} cy={-94} rx={8} ry={7} fill={look.topColor} {...line} />}
    </g>
  )
}

function Leg({ side, knee, ankle, look }: { side: -1 | 1; knee: P; ankle: P; look: Look }) {
  const hip: P = [side * 9, -60]
  const bare = SKIRTS.includes(look.top)
  const widths = look.top === 'hiphop' ? [20, 20, 16] : look.top === 'han-quoc' ? [18, 16.5, 15] : [17, 14.5, 12.5]
  const shin = (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 90
  return (
    <g>
      <path d={tube([hip, knee, ankle], bare ? [11, 9, 7] : widths)} fill={bare ? look.skin : look.bottomColor} {...line} />
      {!bare && <path d={`M${between(hip, knee, 0.75)}q${side * 4} 3 ${side * 6} 0M${between(knee, ankle, 0.7)}q${side * -3} 3 ${side * -6} 1`} fill="none" stroke={tint(look.bottomColor, -0.45)} strokeWidth={1.4} strokeLinecap="round" />}
      {look.top === 'the-thao' && <path d={`M${hip}L${knee}L${ankle}`} fill="none" stroke="#fff" strokeWidth={2.4} />}
      <g transform={`translate(${ankle}) rotate(${shin}) scale(${side * (look.top === 'hiphop' ? 1.2 : 1)} ${look.top === 'hiphop' ? 1.2 : 1})`}>
        <path d="M-7 -3Q0 -6 6 -3Q8 1 14 2.5Q18 5 15 9L-6 9Q-9 4 -7 -3Z" fill={bare ? tint(look.topColor, -0.35) : '#ece7df'} {...line} />
        <path d="M-6.5 6H16Q15 9.5 12 9.5H-4Q-6.5 9 -6.5 6Z" fill={bare ? INK : '#b9b2ac'} {...line} strokeWidth={1.4} />
        {!bare && <path d="M2 -1.5l5 2M0 1.5l5 2" stroke={INK} strokeWidth={1.1} />}
      </g>
    </g>
  )
}

function Torso({ look }: { look: Look }) {
  const base = look.topColor
  const dark = tint(base, -0.3)
  const female = look.gender === 'nu'
  const hem = look.top === 'ao-choang' ? -16 : look.top === 'vay' ? -30 : look.top === 'hiphop' ? -48 : look.top === 'croptop' ? -72 : -55
  const wide = look.top === 'ao-choang' ? 32 : look.top === 'vay' ? 31 : look.top === 'hiphop' ? 25 : female ? 17 : 19
  const waist = look.top === 'hiphop' ? 20 : female ? 12.5 : 16
  const shoulder = look.top === 'hiphop' ? 23 : female ? 16.5 : 20
  return (
    <g>
      {look.top === 'croptop' && <path d="M-13 -76Q0 -72 13 -76L16 -58Q0 -54 -16 -58Z" fill={look.skin} {...line} />}
      {(look.top === 'chan-vay' || look.top === 'cardigan') && (
        <g>
          <path d="M-14 -64Q0 -60 14 -64L29 -33Q0 -25 -29 -33Z" fill={look.bottomColor} {...line} />
          <path d="M-8 -60L-15 -31M0 -59V-29M8 -60L15 -31" fill="none" stroke={tint(look.bottomColor, -0.4)} strokeWidth={1.5} />
        </g>
      )}
      <path d={`M-6 -103Q${1 - shoulder} -101 ${-shoulder} -94L${-waist} -78L${-wide} ${hem}Q0 ${hem + 7} ${wide} ${hem}L${waist} -78L${shoulder} -94Q${shoulder - 1} -101 6 -103Q0 -99 -6 -103Z`} fill={look.top === 'han-quoc' ? '#f6f3ee' : base} {...line} />
      {/* Mảng tối bên phải và dưới cằm. */}
      <path d={`M9 -98L${shoulder} -94L${waist} -78L${wide} ${hem}Q${wide / 2} ${hem + 4} ${wide * 0.35} ${hem + 3}L8 -76Z`} fill={dark} opacity={0.4} />
      <path d="M-9 -101Q0 -88 9 -101Q0 -97 -9 -101Z" fill={dark} opacity={0.6} />
      <path d={`M-12 ${hem - 6}q6 -2 11 1M-10 -80q4 4 9 4`} fill="none" stroke={tint(base, -0.45)} strokeWidth={1.4} strokeLinecap="round" />
      {look.top === 'ao-thun' && <path d="M-7 -102.5Q0 -95 7 -102.5M5 -87h8v8q-4 2 -8 0Z" fill="none" {...line} strokeWidth={1.4} />}
      {look.top === 'khoac' && (
        <>
          <path d={`M-6 -101L0 -80L6 -101V${hem + 4}H-6Z`} fill="#f4f1ec" {...line} strokeWidth={1.5} />
          <path d="M-7 -103L-13 -90L-2 -80M7 -103L13 -90L2 -80" fill={tint(base, 0.15)} {...line} strokeWidth={1.6} />
        </>
      )}
      {look.top === 'hoodie' && <path d="M-13 -102Q0 -80 13 -102Q0 -94 -13 -102ZM-4 -89v14M4 -89v14M-11 -64h22l-3 -9h-16Z" fill={dark} {...line} strokeWidth={1.5} />}
      {look.top === 'vay' && <path d="M-16 -72Q0 -66 16 -72M-12 -66L-18 -33M0 -66V-27M12 -66L18 -33" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinecap="round" />}
      {look.top === 'so-mi' && <path d={`M-7 -103L-11 -93L0 -97L11 -93L7 -103M0 -97V${hem + 3}M-1 -89h2M-1 -80h2M-1 -71h2`} fill={tint(base, 0.2)} {...line} strokeWidth={1.6} />}
      {look.top === 'han-quoc' && (
        <g>
          <path d={`M-14 -97L0 -77L14 -97L${waist + 2} -78L${wide + 2} ${hem}Q0 ${hem + 7} ${-wide - 2} ${hem}L${-waist - 2} -78Z`} fill={base} {...line} />
          <path d="M-7 -103L-10 -94L0 -97L10 -94L7 -103" fill="#fff" {...line} strokeWidth={1.5} />
          <path d={`M-13 -95L0 -77L13 -95M${-wide} ${hem - 4}Q0 ${hem + 2} ${wide} ${hem - 4}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />
        </g>
      )}
      {look.top === 'vest' && (
        <g>
          <path d="M-8 -102L0 -76L8 -102Q0 -98 -8 -102Z" fill="#fff" {...line} strokeWidth={1.5} />
          <path d="M-2.5 -97h5l-1 4l2 14l-3.5 4l-3.5 -4l2 -14Z" fill={tint(look.bottomColor, -0.2)} {...line} strokeWidth={1.2} />
          <path d={`M-9 -102L-13 -91L-7 -89L0 -74L7 -89L13 -91L9 -102M0 -74V${hem + 3}`} fill="none" {...line} strokeWidth={1.8} />
          <circle cx={3} cy={-68} r={1.6} fill={INK} />
        </g>
      )}
      {look.top === 'the-thao' && <path d={`M-7 -103L-8 -94H8L7 -103M0 -94V${hem + 3}M${-waist} -78L-4 -86M${waist} -78L4 -86`} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />}
      {look.top === 'cardigan' && (
        <g>
          <path d={`M-7 -102L0 -82L7 -102Q0 -97 -7 -102Z`} fill="#fff" {...line} strokeWidth={1.4} />
          <path d={`M0 -82V${hem + 3}`} stroke={tint(base, -0.4)} strokeWidth={1.8} />
          {[-76, -68, -60].map((y) => <circle key={y} cx={3} cy={y} r={1.7} fill="#fff" stroke={INK} strokeWidth={1} />)}
        </g>
      )}
      {look.top === 'hiphop' && (
        <g>
          <path d="M-8 -101Q-9 -78 0 -74Q9 -78 8 -101" fill="none" stroke="#f2c14e" strokeWidth={3} strokeDasharray="3.5 1.5" />
          <circle cy={-72} r={4.5} fill="#f2c14e" {...line} strokeWidth={1.4} />
          <path d={`M${-wide + 3} -58Q0 -52 ${wide - 3} -58`} fill="none" stroke="#fff" strokeWidth={3} />
        </g>
      )}
      {look.top === 'croptop' && <path d="M-12 -74Q0 -70 12 -74" fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />}
      {look.top === 'ao-choang' && <path d="M0 -99V-14M-17 -68H17" fill="none" stroke={tint(base, 0.45)} strokeWidth={3} />}
    </g>
  )
}

/** [giãn ngang, giãn dọc, độ xếch] của từng dáng mắt. */
const EYE_FORM: Record<Look['eyeShape'], [number, number, number]> = { tron: [1, 1, 0], 'hanh-nhan': [1.12, 0.78, -4], 'mot-mi': [1.05, 0.66, -2], xech: [1.04, 0.82, -12], cup: [1, 0.9, 10] }

function Eye({ x, face, look }: { x: number; face: Actor['face']; look: Look }) {
  const color = look.eyes
  const [sx, sy, slant] = EYE_FORM[look.eyeShape] ?? EYE_FORM.tron
  const small = face === 'so' || face === 'ngac-nhien'
  const narrow = face === 'ngau' || face === 'gian'
  const s = x < 0 ? -1 : 1
  const ry = narrow ? 6.5 : small ? 11 : 10
  return (
    <g transform={`translate(${x} -134) rotate(${s * slant}) scale(${sx} ${sy})`}>
      {look.gender === 'nu' && <path d={`M${s * 9} ${-ry * 0.55}l${s * 6} -1M${s * 7} ${-ry * 0.85}l${s * 5} -4`} stroke={INK} strokeWidth={2} strokeLinecap="round" />}
      {look.eyeShape !== 'mot-mi' && look.eyeShape !== 'tron' && <path d={`M-7 ${-ry - 3.5}Q0 ${-ry - 6} 7 ${-ry - 3.5}`} fill="none" stroke={INK} strokeWidth={1} />}
      <ellipse rx={9} ry={ry} fill="#fff" />
      <ellipse cy={1} rx={small ? 3.6 : 7} ry={small ? 4.4 : ry - 1} fill={tint(color, -0.45)} />
      {!small && <ellipse cy={ry * 0.4} rx={5.2} ry={ry * 0.42} fill={tint(color, 0.4)} />}
      <ellipse cy={1} rx={small ? 1.6 : 3} ry={small ? 2 : ry * 0.4} fill="#120a16" />
      <circle cx={2.8} cy={-ry * 0.4} r={small ? 1.8 : 3} fill="#fff" />
      <circle cx={-3} cy={ry * 0.45} r={1.5} fill="#fff" />
      <path d={`M${s * -10} ${-ry * 0.45}Q0 ${-ry - 4} ${s * 10} ${-ry * 0.7}L${s * 13} ${-ry * 0.95}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M-5 ${ry}Q0 ${ry + 1.5} 5 ${ry}`} fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

const BROWS: Record<Actor['face'], string> = {
  'binh-thuong': 'M-25 -150Q-17 -154 -9 -151M25 -150Q17 -154 9 -151',
  vui: 'M-25 -150Q-17 -157 -9 -152M25 -150Q17 -157 9 -152',
  so: 'M-26 -149Q-18 -153 -9 -158M26 -149Q18 -153 9 -158',
  buon: 'M-26 -148L-9 -156M26 -148L9 -156',
  khoc: 'M-26 -148L-9 -156M26 -148L9 -156',
  gian: 'M-27 -156L-8 -145M27 -156L8 -145',
  ngau: 'M-27 -150L-8 -145M27 -152L8 -147',
  'ngac-nhien': 'M-25 -155Q-17 -162 -9 -156M25 -155Q17 -162 9 -156',
  nham: 'M-25 -149Q-17 -153 -9 -150M25 -149Q17 -153 9 -150',
  dau: 'M-26 -152L-9 -147M26 -152L9 -147'
}
const MOUTHS: Record<Actor['face'], string> = {
  'binh-thuong': 'M-5 -115Q0 -111 5 -115',
  vui: 'M-11 -119Q0 -117 11 -119Q8 -105 0 -105Q-8 -105 -11 -119Z',
  so: 'M-7 -110Q-6 -119 0 -119Q6 -119 7 -110Q3 -112 0 -110Q-3 -112 -7 -110Z',
  buon: 'M-6 -111Q0 -117 6 -111',
  khoc: 'M-8 -108Q-5 -118 0 -118Q5 -118 8 -108Q0 -112 -8 -108Z',
  gian: 'M-9 -110Q0 -120 9 -110Q0 -112 -9 -110Z',
  ngau: 'M-6 -113Q2 -112 9 -118',
  'ngac-nhien': 'M0 -119C7 -119 7 -107 0 -107C-7 -107 -7 -119 0 -119Z',
  nham: 'M-4 -113h8',
  dau: 'M-8 -111l4 -4l4 4l4 -4l4 4'
}

const NOSE: Record<Look['nose'], string> = { nho: 'M1 -124q2 2 0 3.5', cao: 'M0 -132Q1 -126 3.5 -121.5L0 -120.5', tron: 'M-3 -121.5q3 3.5 6 0' }
/** Miệng khi mặt bình thường; các cảm xúc khác dùng miệng riêng. */
const CALM: Record<Look['mouth'], string> = {
  nho: 'M-5 -115Q0 -111 5 -115',
  rong: 'M-10 -116Q0 -108 10 -116',
  day: 'M-7 -114Q-4 -118 0 -115.5Q4 -118 7 -114Q0 -107 -7 -114Z',
  meo: 'M-8 -116Q-4 -111 0 -115Q4 -111 8 -116'
}

function Face({ face, look }: { face: Actor['face']; look: Look }) {
  const calm = face === 'binh-thuong'
  const lips = calm && look.mouth === 'day'
  const shut = face === 'vui' || face === 'nham' || face === 'dau'
  const open = face === 'vui' || face === 'so' || face === 'khoc' || face === 'gian' || face === 'ngac-nhien'
  return (
    <g>
      {/* Râu rậm che má thì thôi má hồng. */}
      {look.blush !== 'khong' && look.beard !== 'quai-non' && look.beard !== 'dai' && <g fill="#ff7d8e" opacity={face === 'vui' ? 0.5 : 0.28}><ellipse cx={-24} cy={-119} rx={7.5} ry={4} /><ellipse cx={24} cy={-119} rx={7.5} ry={4} /></g>}
      {shut ? (
        <path d={face === 'vui' ? 'M-26 -132Q-17 -143 -8 -132M8 -132Q17 -143 26 -132' : face === 'dau' ? 'M-26 -140L-10 -133L-26 -127M26 -140L10 -133L26 -127' : 'M-26 -134Q-17 -127 -8 -134M8 -134Q17 -127 26 -134'} fill="none" {...line} strokeWidth={3} />
      ) : (
        <g className="dm-blink"><Eye x={-17} face={face} look={look} /><Eye x={17} face={face} look={look} /></g>
      )}
      <path d={BROWS[face]} fill="none" {...line} strokeWidth={look.gender === 'nu' ? 1.7 : 3} />
      <path d={NOSE[look.nose] ?? NOSE.nho} fill="none" {...line} strokeWidth={1.4} />
      <path d={calm ? (CALM[look.mouth] ?? CALM.nho) : MOUTHS[face]} fill={open ? '#8a2f45' : lips ? '#d9606f' : 'none'} {...line} strokeWidth={lips ? 1.3 : 1.9} />
      {face === 'vui' && <path d="M-6 -108Q0 -113 6 -108Q0 -104 -6 -108Z" fill="#ff8f9f" />}
      {face === 'so' && <path d="M31 -158q8 12 0 15q-8 -3 0 -15z" fill="#aee3ff" {...line} strokeWidth={1.4} />}
      {face === 'khoc' && <path d="M-25 -124q-6 12 0 14q6 -2 0 -14zM25 -124q-6 12 0 14q6 -2 0 -14z" fill="#9fdcff" {...line} strokeWidth={1.2} />}
      {face === 'gian' && <path d="M24 -170l5 5l5 -5M34 -160l-5 -5l-5 5" fill="none" stroke="#e5484d" strokeWidth={2.6} strokeLinecap="round" />}
    </g>
  )
}

const BANGS: Record<Exclude<Look['hair'], 'troc'>, string> = {
  ngan: 'M-37 -128C-50 -168 -30 -188 -8 -188L-3 -197L3 -189L12 -194L13 -187C36 -184 48 -162 37 -128L33 -144L29 -137C29 -150 24 -160 18 -164C16 -154 5 -147 -9 -147C-2 -152 2 -158 2 -163C-7 -154 -17 -151 -27 -152L-22 -157C-29 -153 -32 -143 -33 -134Z',
  dai: 'M-39 -100C-47 -140 -48 -190 0 -190C48 -190 47 -140 39 -100C34 -116 33 -128 31 -142C26 -152 12 -158 4 -172C0 -158 -12 -148 -29 -144C-31 -128 -33 -112 -39 -100Z',
  bob: 'M-38 -112C-48 -150 -44 -189 0 -189C44 -189 48 -150 38 -112L31 -122L30 -148Q22 -145 16 -151Q10 -146 3 -150Q-6 -144 -13 -150Q-21 -145 -30 -148L-31 -122Z',
  dung: 'M-37 -130L-52 -156L-39 -157L-50 -182L-29 -177L-30 -200L-11 -187L-2 -208L9 -188L28 -203L26 -183L49 -186L39 -166L53 -154L37 -130L32 -150L24 -143L18 -164L8 -147L2 -166L-10 -148L-14 -165L-26 -145L-30 -157Z',
  'duoi-ngua': 'M-37 -126C-48 -170 -34 -189 0 -189C34 -189 48 -170 37 -126C33 -140 33 -150 26 -158C14 -148 -2 -146 -14 -150C-8 -154 -4 -158 -2 -163C-12 -154 -22 -152 -28 -153C-33 -146 -34 -136 -37 -126Z',
  bui: 'M-36 -132C-46 -170 -30 -187 0 -187C30 -187 46 -170 36 -132C32 -154 20 -166 4 -168C-12 -166 -30 -154 -36 -132Z',
  'ivy-league': 'M-36 -136C-42 -170 -32 -186 -8 -189C14 -198 42 -184 39 -158C40 -148 38 -142 36 -136L33 -153C27 -164 14 -168 0 -165C-12 -161 -21 -164 -23 -171C-26 -161 -31 -154 -33 -138Z',
  'side-part': 'M-37 -130C-48 -176 -24 -192 4 -191C36 -193 49 -168 37 -130L33 -147C29 -155 22 -151 15 -148C3 -146 -11 -155 -19 -172C-22 -162 -28 -157 -32 -150L-33 -134Z',
  'two-block': 'M-39 -136C-46 -180 -26 -193 0 -193C26 -193 46 -180 39 -136L32 -143C29 -147 25 -148 21 -146C13 -147 6 -155 4 -165C0 -153 -10 -143 -23 -143C-28 -143 -31 -141 -33 -139Z',
  undercut: 'M-30 -158C-40 -190 -12 -206 14 -199C36 -197 42 -178 31 -158C22 -170 10 -174 -4 -172C-16 -172 -24 -166 -30 -158Z',
  mullet: 'M-37 -128C-48 -170 -30 -190 0 -190C32 -190 48 -170 37 -128L32 -148L26 -140L20 -160L10 -146L4 -162L-8 -147L-12 -160L-24 -146L-28 -156L-33 -134Z',
  xoan: 'M-37 -134a10 10 0 0 1 -4 -18a11 11 0 0 1 6 -20a12 12 0 0 1 17 -13a13 13 0 0 1 22 -2a12 12 0 0 1 20 8a11 11 0 0 1 12 18a10 10 0 0 1 -1 27a9 9 0 0 1 -5 -13a9 9 0 0 1 -10 -11a10 10 0 0 1 -15 -2a10 10 0 0 1 -15 1a9 9 0 0 1 -13 5a9 9 0 0 1 -10 10a9 9 0 0 1 -4 10Z',
  layer: 'M-40 -96C-50 -150 -46 -191 0 -191C46 -191 50 -150 40 -96C34 -108 37 -118 32 -126C33 -148 14 -153 2 -176C-8 -154 -32 -148 -32 -126C-37 -118 -34 -108 -40 -96Z',
  wolf: 'M-40 -108C-52 -160 -40 -192 0 -192C40 -192 52 -160 40 -108L33 -128L36 -134L27 -156L19 -145L12 -162L3 -146L-5 -162L-14 -146L-21 -158L-31 -136L-33 -140L-33 -126Z',
  hime: 'M-41 -104L-41 -150C-43 -193 43 -193 41 -150L41 -104L27 -104L28 -148Q0 -143 -28 -148L-27 -104Z',
  'uon-song': 'M-40 -98C-52 -108 -36 -118 -44 -132C-52 -176 -28 -192 4 -191C40 -192 52 -168 42 -136C50 -120 34 -112 40 -98C28 -104 36 -118 32 -130C34 -148 20 -150 10 -148C-4 -150 -12 -158 -17 -170C-22 -158 -34 -150 -32 -130C-28 -116 -40 -108 -40 -98Z',
  pixie: 'M-38 -116C-52 -170 -30 -192 2 -191C36 -192 50 -166 38 -120L34 -142C31 -152 25 -155 17 -157C4 -146 -16 -145 -30 -141L-32 -128Z',
  'hai-bim': 'M-37 -130C-48 -174 -30 -189 0 -189C30 -189 48 -174 37 -130L32 -150Q22 -145 15 -152Q8 -146 0 -153Q-8 -146 -15 -152Q-22 -145 -32 -150Z'
}
const LONG_BACK = 'M-40 -150C-46 -196 46 -196 40 -150C48 -112 50 -86 44 -60Q22 -68 0 -64Q-22 -68 -44 -60C-50 -86 -48 -112 -40 -150Z'
const BEHIND: Partial<Record<Look['hair'], string>> = {
  layer: LONG_BACK,
  hime: LONG_BACK,
  mullet: 'M-36 -150C-44 -190 44 -190 36 -150L42 -108L52 -94L35 -100L30 -88L21 -108L-21 -108L-30 -88L-35 -100L-52 -94L-42 -108Z',
  wolf: 'M-40 -150C-46 -196 46 -196 40 -150L46 -118L60 -104L45 -106L53 -76L35 -92L28 -70L17 -100L-17 -100L-28 -70L-35 -92L-53 -76L-45 -106L-60 -104L-46 -118Z',
  'uon-song': 'M-40 -150C-46 -196 46 -196 40 -150C58 -134 40 -120 52 -106C64 -92 44 -84 52 -66C40 -58 30 -70 22 -62C14 -72 6 -62 0 -66C-6 -62 -14 -72 -22 -62C-30 -70 -40 -58 -52 -66C-44 -84 -64 -92 -52 -106C-40 -120 -58 -134 -40 -150Z',
  'hai-bim': 'M-32 -150C-58 -146 -66 -116 -60 -92C-58 -82 -62 -74 -68 -68C-50 -66 -40 -84 -42 -98C-44 -118 -36 -132 -28 -136ZM32 -150C58 -146 66 -116 60 -92C58 -82 62 -74 68 -68C50 -66 40 -84 42 -98C44 -118 36 -132 28 -136Z',
  dai: 'M-40 -150C-46 -196 46 -196 40 -150C48 -112 52 -88 46 -62Q36 -70 34 -62Q28 -74 20 -68L-20 -68Q-28 -74 -34 -62Q-36 -70 -46 -62C-52 -88 -48 -112 -40 -150Z',
  bob: 'M-40 -150C-46 -196 46 -196 40 -150L45 -112Q34 -101 22 -110L-22 -110Q-34 -101 -45 -112Z',
  'duoi-ngua': 'M26 -176C58 -190 72 -160 66 -132C63 -116 72 -102 78 -92C54 -96 46 -116 48 -134C50 -150 42 -158 32 -158Z'
}

function Hair({ look }: { look: Look }) {
  if (look.hair === 'troc') return <path d="M-20 -171Q-6 -179 12 -175" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
  return (
    <g>
      {/* Undercut: hai bên cạo sát, chỉ còn chân tóc mờ. */}
      {look.hair === 'undercut' && <path d="M-36 -138C-40 -166 -24 -178 0 -178C24 -178 40 -166 36 -138L31 -154Q16 -166 -2 -164Q-20 -164 -31 -154Z" fill={look.hairColor} opacity={0.45} />}
      {look.hair === 'hai-bim' && <path d="M-40 -140l-9 5M40 -140l9 5" stroke="#e5688a" strokeWidth={6} strokeLinecap="round" />}
      {look.hair === 'bui' && <><circle cy={-195} r={17} fill={look.hairColor} {...line} /><path d="M-10 -201Q0 -209 10 -201" fill="none" stroke={tint(look.hairColor, 0.3)} strokeWidth={3} strokeLinecap="round" /></>}
      <path d={BANGS[look.hair]} fill={look.hairColor} {...line} />
      {/* Vệt bóng và các sợi tóc. */}
      <path d="M-27 -171Q-8 -185 14 -180M20 -177Q26 -173 29 -168" fill="none" stroke={tint(look.hairColor, 0.32)} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-30 -160Q-24 -174 -10 -178M8 -176Q20 -168 24 -156M-2 -180Q2 -172 0 -166" fill="none" stroke={tint(look.hairColor, -0.5)} strokeWidth={1.3} strokeLinecap="round" />
    </g>
  )
}

/** Phần râu nằm dưới miệng, vẽ trước gương mặt. */
const BEARD: Partial<Record<Look['beard'], string>> = {
  'quai-non': 'M-36 -138C-36 -112 -20 -97 0 -96C20 -97 36 -112 36 -138C31 -124 24 -121 15 -123Q0 -127 -15 -123C-24 -121 -31 -124 -36 -138Z',
  dai: 'M-33 -130C-32 -108 -24 -92 -14 -81Q-7 -72 0 -62Q7 -72 14 -81C24 -92 32 -108 33 -130C26 -119 15 -123 0 -124C-15 -123 -26 -119 -33 -130Z',
  de: 'M-9 -107Q0 -103 9 -107Q8 -95 0 -90Q-8 -95 -9 -107Z'
}
const STUBBLE = 'M-33 -127C-30 -114 -22 -109 -12 -106Q0 -101 12 -106C22 -109 30 -114 33 -127C24 -117 14 -123 0 -122C-14 -123 -24 -117 -33 -127Z'
const MUSTACHE = 'M0 -120.5C-5 -124 -12 -121 -14 -115C-9 -118 -4 -117 0 -118C4 -117 9 -118 14 -115C12 -121 5 -124 0 -120.5Z'

function Beard({ look }: { look: Look }) {
  const shape = BEARD[look.beard]
  if (look.beard === 'lun-phun') return <path d={STUBBLE} fill={look.beardColor} opacity={0.3} />
  if (!shape) return null
  return (
    <g>
      <path d={shape} fill={look.beardColor} {...line} />
      {/* Chừa da quanh miệng để nét miệng không chìm vào râu. */}
      {look.beard !== 'de' && <ellipse cy={-112.5} rx={13} ry={8} fill={look.skin} />}
    </g>
  )
}

/** Ria nằm trên miệng, vẽ sau gương mặt. */
const Mustache = ({ look }: { look: Look }) =>
  look.beard === 'ria' || look.beard === 'de' || look.beard === 'quai-non' || look.beard === 'dai' ? <path d={MUSTACHE} fill={look.beardColor} {...line} strokeWidth={1.4} /> : null

/** Một tròng kính bên phải, tâm ở (17, -134); bên trái lật gương. */
const LENS: Record<Exclude<Look['glasses'], 'khong'>, string> = {
  'bo-goc': 'M13 -146h8q9 0 9 9v5q0 9 -9 9h-8q-9 0 -9 -9v-5q0 -9 9 -9Z',
  tron: 'M4 -134a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z',
  vuong: 'M7 -144h20q3 0 3 3v15q0 3 -3 3h-20q-3 0 -3 -3v-15q0 -3 3 -3Z',
  'mat-meo': 'M4 -138Q6 -144 17 -144Q28 -145 35 -151Q33 -138 30 -132Q27 -123 16 -123Q5 -124 4 -138Z',
  ram: 'M5 -143Q18 -147 31 -143Q31 -124 19 -123Q6 -123 5 -143Z'
}

function Glasses({ look }: { look: Look }) {
  // Nhân vật AI vẽ trước đây đeo kính qua "extra".
  const kind = look.glasses && look.glasses !== 'khong' ? look.glasses : look.extra === 'kinh' ? 'bo-goc' : null
  if (!kind) return null
  const frame = look.glassesColor ?? INK
  const dark = kind === 'ram'
  return (
    <g stroke={frame} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={LENS[kind]} fill={dark ? '#14121c' : '#cfeaff'} fillOpacity={dark ? 0.92 : 0.18} />
          <path d="M30 -137L37 -134" fill="none" />
          {dark && <path d="M10 -139l7 -2" stroke="#fff" strokeOpacity={0.55} />}
        </g>
      ))}
      <path d="M-4 -138q4 -3 8 0" fill="none" />
    </g>
  )
}

function Extra({ look }: { look: Look }) {
  if (look.extra === 'non') return <g {...line}><path d="M-39 -167Q-34 -204 0 -204Q34 -204 39 -167Q0 -180 -39 -167Z" fill={look.topColor} /><path d="M-39 -167Q0 -180 39 -167Q60 -164 62 -154Q30 -168 -36 -158Z" fill={tint(look.topColor, -0.3)} /></g>
  if (look.extra === 'sung') return <path d="M-28 -176Q-46 -196 -38 -216Q-30 -196 -12 -186ZM28 -176Q46 -196 38 -216Q30 -196 12 -186Z" fill="#8c3b4a" {...line} />
  if (look.extra === 'tai-meo') return <g {...line}><path d="M-38 -166L-39 -207L-10 -185ZM38 -166L39 -207L10 -185Z" fill={look.hairColor} /><path d="M-32 -175L-33 -195L-19 -185ZM32 -175L33 -195L19 -185Z" fill="#ffa9b8" strokeWidth={1} /></g>
  return null
}

const TALL: Record<Look['height'], number> = { thap: 0.86, vua: 1, cao: 1.17 }
const WIDE: Record<Look['build'], number> = { manh: 0.86, vua: 1, dam: 1.24 }

const WING = 'M10 -86C40 -138 86 -138 96 -108C86 -110 82 -104 84 -96C74 -102 68 -96 70 -86C60 -92 52 -86 54 -76C40 -82 22 -74 10 -68Z'

function Body({ look, pose, face }: { look: Look; pose: Pose; face: Actor['face'] }) {
  const [leftArm, rightArm] = ARMS[pose]
  const [leftLeg, rightLeg] = LEGS[pose]
  const skinShade = tint(look.skin, -0.2)
  const tall = TALL[look.height] ?? 1
  const body = `scale(${WIDE[look.build] ?? 1} ${tall})`
  // Chiều cao chỉ kéo thân và chân; đầu giữ nguyên cỡ, nâng theo cổ.
  const head = `translate(0 ${-105 * (tall - 1)})`
  return (
    <g transform={TILT[pose]}>
      {look.extra === 'canh' && <g fill="#fdfbff" {...line} transform={body}><path d={WING} /><path d={WING} transform="scale(-1 1)" /></g>}
      {BEHIND[look.hair] && <path d={BEHIND[look.hair]} transform={head} fill={tint(look.hairColor, -0.2)} {...line} />}
      <g transform={body}>
      <Leg side={-1} knee={leftLeg[0]} ankle={leftLeg[1]} look={look} />
      <Leg side={1} knee={rightLeg[0]} ankle={rightLeg[1]} look={look} />
      {!SKIRTS.includes(look.top) && look.top !== 'ao-choang' && <path d="M-17 -62Q0 -58 17 -62L17 -52Q8 -48 0 -54Q-8 -48 -17 -52Z" fill={look.bottomColor} {...line} />}
      <path d="M-6 -112h12v11q-6 5 -12 0Z" fill={skinShade} {...line} strokeWidth={1.6} />
      <Torso look={look} />
      <Arm side={-1} elbow={leftArm[0]} hand={leftArm[1]} look={look} />
      <Arm side={1} elbow={rightArm[0]} hand={rightArm[1]} look={look} pointing={pose === 'chi'} />
      </g>
      {/* Đầu */}
      <g transform={head}>
      {[-1, 1].map((s) => <g key={s}><ellipse cx={s * 36} cy={-132} rx={6.5} ry={9} fill={look.skin} {...line} /><path d={`M${s * 36} -136q${s * 3} 4 0 8`} fill="none" stroke={skinShade} strokeWidth={1.5} /></g>)}
      <path d="M-36 -150C-37 -126 -28 -112 -12 -106Q0 -101 12 -106C28 -112 37 -126 36 -150C36 -189 -36 -189 -36 -150Z" fill={look.skin} {...line} />
      {look.hair !== 'troc' && <path d="M-35 -150C-34 -182 34 -182 35 -150L28 -146Q18 -158 4 -154Q-12 -142 -30 -145Z" fill={skinShade} opacity={0.55} />}
      <path d="M33 -136Q32 -116 12 -106Q26 -118 27 -134Z" fill={skinShade} opacity={0.5} />
      <Beard look={look} />
      <Face face={face} look={look} />
      <Mustache look={look} />
      <Hair look={look} />
      <Glasses look={look} />
      <Extra look={look} />
      </g>
    </g>
  )
}

export function Character({ actor, look, delay = 0 }: { actor: Actor; look: Look; delay?: number }) {
  const scale = actor.h / 200
  const grounded = actor.pose === 'dung' || actor.pose === 'chi' || actor.pose === 'vay-tay' || actor.pose === 'chay' || actor.pose === 'ngoi'
  return (
    <g transform={`translate(${actor.x} ${actor.y}) scale(${actor.flip ? -scale : scale} ${scale})`}>
      {grounded && !actor.out && <ellipse cy={2} rx={34} ry={6} fill="#14081f" opacity={0.28} />}
      <g className={actor.pose === 'bay' || actor.pose === 'nga' ? 'dm-bay' : actor.pose === 'chay' ? 'dm-run' : 'dm-breathe'} style={{ animationDelay: `${delay}s` }}>
        <Body look={look} pose={actor.pose} face={actor.face} />
      </g>
    </g>
  )
}
