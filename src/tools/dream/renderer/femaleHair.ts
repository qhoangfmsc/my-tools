/**
 * The layered female hairstyles; coordinates and building blocks are explained in `hairKit`. Long hair bows out a
 * little over the shoulders and its ends tuck back in, the way real hair falls, instead of flaring wider and wider.
 */
import type { HAIR_BY_GENDER } from '../shared/types'
import { type Lock, mirror, type Style } from './hairKit'

const PINK = '#e8758f'
const RED = '#c8384a'

/** Hair falling behind the shoulders to `end`, three layers a side, ends tucked in. */
const drape = (end: number, extra: Partial<Lock> = {}): Lock[] =>
  mirror([
    { r: [-34, -158], t: [-40, end], w: 20, b: -7, f: 2, ...extra },
    { r: [-24, -166], t: [-31, end + 5], w: 20, b: -5, f: 2, ...extra, wave: extra.wave && -extra.wave },
    { r: [-12, -172], t: [-20, end], w: 20, b: -3, f: 1, ...extra }
  ])
/** Locks falling from the temples in front of the shoulders, framing the face, ends tucked in. */
const frame = (end: number, extra: Partial<Lock> = {}): Lock[] => mirror([{ r: [-36, -166], t: [-38, end], w: 13, b: -4, f: 3, ...extra }])
/** Light see-through bangs, brows showing between the locks. */
const airyBangs = (y: number): Lock[] => [
  { t: [-26, y - 2], w: 16, b: -2, f: 1 },
  { t: [-13, y + 2], w: 15, b: -1, f: 1 },
  { t: [0, y], w: 15 },
  { t: [13, y + 2], w: 15, b: 1, f: -1 },
  { t: [26, y - 2], w: 16, b: 2, f: -1 }
]
export const FEMALE: Record<(typeof HAIR_BY_GENDER.female)[number], Style> = {
  long: {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -126 },
    back: drape(-58),
    locks: [...frame(-88), ...airyBangs(-144)]
  },
  hime: {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -128 },
    back: drape(-56),
    locks: [
      // The hime cut: cheek-length side locks and bangs, all cut straight across.
      ...mirror([{ r: [-36, -166], t: [-40, -110], w: 15 }, { r: [-30, -170], t: [-34, -112], w: 13 }]),
      ...[-30, -18, -6, 6, 18, 30].map((x): Lock => ({ t: [x, -145], w: 16 }))
    ]
  },
  curtain: {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -126 },
    back: drape(-60),
    locks: [...frame(-90), ...mirror([{ t: [-30, -138], w: 18, b: -6, f: 3 }, { t: [-13, -152], w: 15, b: -5, f: 2 }])]
  },
  'side-swept': {
    part: [14, -200],
    cap: { top: -202, side: 44, low: -126 },
    back: drape(-58),
    locks: [
      ...frame(-86),
      { t: [32, -146], w: 16, b: 3, f: -2 },
      { t: [2, -154], w: 18, b: -3, f: 1 },
      { t: [-16, -148], w: 22, b: -5, f: 3 },
      { t: [-34, -134], w: 22, b: -6, f: 4 }
    ]
  },
  wavy: {
    part: [-8, -200],
    cap: { top: -203, side: 45, low: -126 },
    back: drape(-60, { wave: 5 }),
    locks: [...frame(-86, { wave: 4 }), ...mirror([{ t: [-30, -138], w: 18, b: -6, f: 3 }]), { t: [-12, -150], w: 18, b: 4, f: 2 }, { t: [8, -152], w: 18, b: 5, f: 2 }]
  },
  'curly-long': {
    part: [0, -200],
    cap: { top: -205, side: 47, low: -124 },
    back: [...drape(-62, { wave: 10, w: 22 }), ...mirror([{ r: [-38, -150], t: [-44, -72], w: 18, b: -8, f: 3, wave: -10 }])],
    locks: [
      ...frame(-86, { wave: 8, w: 15 }),
      ...mirror([{ t: [-26, -144], w: 16, b: -4, f: 5 }, { t: [-10, -150], w: 15, b: -3, f: 4 }]),
      { t: [3, -146], w: 14, b: 3, f: -4 }
    ]
  },
  bob: {
    part: [-8, -200],
    cap: { top: -203, side: 45, low: -118 },
    back: mirror([{ t: [-42, -104], w: 20, b: -6, f: 6 }, { t: [-44, -128], w: 20, b: -6, f: 5 }]),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-38, -104], w: 18, b: -6, f: 6 }, { r: [-28, -172], t: [-31, -110], w: 15, b: -5, f: 5 }]),
      ...airyBangs(-146)
    ]
  },
  'wavy-bob': {
    part: [-10, -200],
    cap: { top: -203, side: 46, low: -118 },
    back: mirror([{ t: [-44, -90], w: 22, b: -7, f: 5, wave: 4 }, { t: [-46, -120], w: 20, b: -6, f: 4, wave: -3 }]),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-40, -92], w: 16, b: -6, f: 5, wave: 4 }, { r: [-30, -172], t: [-33, -112], w: 14, b: -5, f: 4, wave: -3 }]),
      { t: [-28, -142], w: 18, b: -4, f: 3 },
      { t: [-10, -150], w: 20, b: 5, f: 3 },
      { t: [10, -150], w: 20, b: 6, f: 3 },
      { t: [28, -140], w: 18, b: 5, f: 2 }
    ]
  },
  layer: {
    part: [0, -200],
    cap: { top: -203, side: 45, low: -124 },
    back: drape(-74),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-40, -96], w: 14, b: -6, f: 4 }, { r: [-32, -170], t: [-36, -120], w: 14, b: -6, f: 4 }]),
      ...mirror([{ t: [-28, -140], w: 17, b: -5, f: 3 }, { t: [-12, -151], w: 15, b: -4, f: 2 }])
    ]
  },
  ponytail: {
    part: [0, -200],
    cap: { top: -203, side: 43, low: -132 },
    back: [
      // A high tail tied at the back of the crown, falling behind the right shoulder.
      { r: [18, -194], t: [40, -96], w: 24, b: 12, f: -5 },
      { r: [16, -192], t: [30, -104], w: 20, b: 8, f: -3 }
    ],
    locks: [...mirror([{ r: [-36, -164], t: [-39, -116], w: 9, b: -3, f: 3 }]), ...airyBangs(-146)],
    ornaments: [{ kind: 'ribbon', at: [28, -196], size: 9, color: PINK, angle: 30 }]
  },
  pigtails: {
    part: [0, -200],
    cap: { top: -202, side: 43, low: -132 },
    back: mirror([
      { r: [-42, -172], t: [-50, -72], w: 24, b: -10, f: 5 },
      { r: [-42, -170], t: [-44, -84], w: 18, b: -6, f: 4 }
    ]),
    locks: [...mirror([{ r: [-36, -164], t: [-39, -118], w: 9, b: -3, f: 3 }]), ...airyBangs(-144)],
    ornaments: [{ kind: 'ribbon', at: [-42, -174], size: 10, color: PINK }, { kind: 'ribbon', at: [42, -174], size: 10, color: PINK }]
  },
  braid: {
    part: [-14, -200],
    cap: { top: -202, side: 44, low: -128 },
    back: mirror([{ t: [-46, -150], w: 22, b: -4 }]),
    locks: [
      { r: [-36, -166], t: [-39, -112], w: 10, b: -3, f: 3 },
      { r: [10, -190], t: [34, -116], w: 22, b: 6 },
      { t: [-30, -144], w: 18, b: -2 },
      { t: [-12, -148], w: 22, b: 5, f: 3 },
      { t: [8, -146], w: 22, b: 6, f: 3 },
      { t: [26, -140], w: 20, b: 6, f: 3 }
    ],
    ornaments: [{ kind: 'braid', from: [34, -124], to: [36, -68], w: 15 }, { kind: 'ribbon', at: [36, -70], size: 8, color: PINK }]
  },
  bun: {
    part: [0, -200],
    cap: { top: -201, side: 42, low: -134 },
    locks: [...frame(-110, { w: 8, wave: 3 }), ...airyBangs(-146)],
    ornaments: [{ kind: 'bun', at: [0, -206], r: 17 }]
  },
  'half-up': {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -126 },
    back: drape(-58),
    locks: [...frame(-88), ...airyBangs(-145)],
    ornaments: [{ kind: 'ribbon', at: [0, -203], size: 10, color: PINK, tails: 14 }]
  },
  'ancient-bun': {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -128 },
    back: drape(-54),
    locks: [
      // Two thin strands left loose in front of the ears, falling to the chest.
      ...frame(-80, { w: 8, wave: 3 }),
      ...mirror([{ t: [-32, -138], w: 18, b: -6, f: 3 }, { t: [-15, -154], w: 16, b: -5, f: 2 }])
    ],
    ornaments: [
      { kind: 'bun', at: [0, -212], r: 17 },
      { kind: 'bun', at: [-20, -204], r: 10 },
      { kind: 'pin', at: [14, -214], angle: 35 },
      { kind: 'pin', at: [-24, -208], angle: -40, color: RED }
    ]
  },
  pixie: {
    part: [-14, -200],
    cap: { top: -203, side: 43, low: -136 },
    back: mirror([{ t: [-46, -146], w: 20, b: -4, f: -3 }]),
    locks: [
      ...mirror([{ t: [-42, -128], w: 14, b: -5, f: 3 }]),
      { t: [-30, -146], w: 18, b: -2 },
      { t: [-12, -148], w: 20, b: 6, f: 3 },
      { t: [8, -141], w: 22, b: 7, f: 4 },
      { t: [26, -134], w: 18, b: 6, f: 4 }
    ]
  },
  'space-buns': {
    part: [0, -200],
    cap: { top: -201, side: 43, low: -132 },
    locks: [...frame(-104, { w: 8, wave: 3 }), ...airyBangs(-146)],
    ornaments: [{ kind: 'bun', at: [-27, -200], r: 14 }, { kind: 'bun', at: [27, -200], r: 14 }, { kind: 'ribbon', at: [-27, -186], size: 6, color: PINK }, { kind: 'ribbon', at: [27, -186], size: 6, color: PINK }]
  },
  // Drill curls: long ringlets springing down beside the face, a ribbon on top.
  'drill-curls': {
    part: [0, -200],
    cap: { top: -203, side: 45, low: -128 },
    back: drape(-66, { wave: 7 }),
    locks: [
      ...mirror([{ r: [-38, -160], t: [-52, -70], w: 20, b: -6, f: 3, wave: 9 }, { r: [-36, -164], t: [-44, -84], w: 14, b: -4, f: 2, wave: -8 }]),
      ...[-28, -14, 0, 14, 28].map((x): Lock => ({ t: [x, -146], w: 16, b: x / 10, f: -x / 14 }))
    ],
    ornaments: [{ kind: 'ribbon', at: [-22, -194], size: 11, color: RED, angle: -20 }]
  },
  // Side ponytail tied above the right ear, falling in front of the shoulder.
  'side-pony': {
    part: [-10, -200],
    cap: { top: -202, side: 44, low: -130 },
    back: mirror([{ t: [-46, -150], w: 22, b: -4 }]),
    locks: [
      { r: [-36, -166], t: [-40, -108], w: 11, b: -4, f: 3, wave: 2 },
      ...airyBangs(-145),
      { r: [34, -172], t: [48, -78], w: 26, b: 9, f: -4, wave: 3 },
      { r: [36, -170], t: [40, -90], w: 16, b: 5, f: -3, wave: -3 }
    ],
    ornaments: [{ kind: 'ribbon', at: [37, -174], size: 9, color: PINK, angle: 20 }]
  },
  // Hush cut: long and airy with short layers flicking out around the cheeks, curtain bangs.
  'hush-cut': {
    part: [0, -200],
    cap: { top: -204, side: 46, low: -126 },
    back: drape(-64, { f: -4 }),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-47, -106], w: 14, b: -6, f: -6 }, { r: [-34, -168], t: [-45, -128], w: 14, b: -6, f: -6 }]),
      ...mirror([{ t: [-28, -137], w: 16, b: -6, f: 4 }, { t: [-12, -150], w: 14, b: -4, f: 2 }])
    ]
  },
  'twin-braids': {
    part: [0, -200],
    cap: { top: -202, side: 44, low: -130 },
    back: mirror([{ t: [-46, -150], w: 22, b: -4 }]),
    locks: [...mirror([{ r: [-36, -164], t: [-40, -124], w: 14, b: -4, f: 2 }]), ...airyBangs(-145)],
    ornaments: [
      { kind: 'braid', from: [-38, -124], to: [-40, -66], w: 13 },
      { kind: 'braid', from: [38, -124], to: [40, -66], w: 13 },
      { kind: 'ribbon', at: [-40, -66], size: 7, color: PINK },
      { kind: 'ribbon', at: [40, -66], size: 7, color: PINK }
    ]
  }
}
