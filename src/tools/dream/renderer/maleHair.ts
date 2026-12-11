/** The layered male hairstyles; coordinates and building blocks are explained in `hairKit`. */
import type { HAIR_BY_GENDER } from '../shared/types'
import { fan, mirror, row, type Style } from './hairKit'

export const MALE: Record<(typeof HAIR_BY_GENDER.male)[number], Style> = {
  'side-part': {
    part: [-16, -200],
    cap: { top: -203, side: 43, low: -138 },
    back: mirror([{ t: [-50, -142], w: 24, b: -6 }, { t: [-46, -170], w: 20, b: -4 }]),
    locks: [
      ...mirror([{ t: [-46, -128], w: 16, b: -6, f: -3 }]),
      { t: [-38, -146], w: 18, b: -4 },
      { t: [-28, -150], w: 18, b: -3 },
      { t: [-10, -148], w: 24, b: 6, f: 4 },
      { t: [8, -148], w: 26, b: 7, f: 4 },
      { t: [26, -146], w: 24, b: 7, f: 4 },
      { t: [40, -138], w: 20, b: 6, f: 3 }
    ]
  },

  'middle-part': {
    part: [0, -200],
    cap: { top: -203, side: 44, low: -130 },
    back: mirror([{ t: [-52, -128], w: 26, b: -7 }, { t: [-46, -168], w: 20, b: -4 }]),
    locks: mirror([
      { t: [-46, -120], w: 18, b: -6, f: -3 },
      { t: [-38, -130], w: 20, b: -6, f: -2 },
      { t: [-26, -142], w: 22, b: -7, f: -3 },
      { t: [-12, -153], w: 20, b: -6, f: -3 }
    ])
  },

  'textured-crop': {
    part: [0, -200],
    cap: { top: -202, side: 41, low: -148 },
    back: mirror([{ t: [-44, -162], w: 20, b: -3 }]),
    locks: [...mirror([{ t: [-41, -150], w: 14, b: -3 }]), ...row([-28, -19, -10, -1, 8, 17, 26], [-156, -151], 15)]
  },
  'ivy-league': {
    part: [-10, -200],
    cap: { top: -203, side: 42, low: -142 },
    back: mirror([{ t: [-47, -150], w: 22, b: -5 }, { t: [-44, -172], w: 20, b: -4 }]),
    locks: [
      ...mirror([{ t: [-44, -136], w: 16, b: -5, f: -2 }]),
      { t: [-30, -158], w: 20, b: -4 },
      { t: [-16, -161], w: 22, b: -2 },
      { t: [0, -162], w: 24, b: 4, f: 3 },
      { t: [17, -161], w: 24, b: 5, f: 3 },
      { t: [32, -155], w: 22, b: 5, f: 3 }
    ]
  },
  fluffy: {
    part: [0, -201],
    cap: { top: -206, side: 48, low: -128 },
    back: mirror([{ t: [-56, -130], w: 26, b: -8, f: 4 }, { t: [-56, -160], w: 24, b: -8, f: 4 }]),
    locks: [
      ...mirror([{ t: [-50, -124], w: 20, b: -8, f: 5 }, { t: [-44, -140], w: 20, b: -6, f: 5 }]),
      { t: [-30, -146], w: 20, b: -6, f: 6 },
      { t: [-16, -144], w: 20, b: -5, f: 6 },
      { t: [28, -146], w: 20, b: 6, f: -6 },
      { t: [14, -144], w: 20, b: 5, f: -6 },
      { t: [-1, -147], w: 20, b: 4, f: -6 }
    ]
  },
  messy: {
    part: [2, -200],
    cap: { top: -204, side: 46, low: -132 },
    back: mirror([{ t: [-54, -130], w: 24, b: -8, f: -5 }, { t: [-54, -160], w: 22, b: -6, f: -5 }, { t: [-42, -190], w: 18, b: -4, f: -4 }]),
    locks: [
      ...mirror([{ t: [-48, -118], w: 16, b: -7, f: -6 }, { t: [-42, -130], w: 16, b: -4, f: 4 }]),
      { t: [-22, -211], w: 8, b: -3, f: -3 },
      { t: [20, -212], w: 8, b: 3, f: 3 },
      { t: [-32, -140], w: 18, b: -5, f: -3 },
      { t: [28, -134], w: 18, b: -2, f: -4 },
      { t: [-20, -134], w: 18, b: 2, f: 4 },
      { t: [16, -140], w: 18, b: 5, f: 2 },
      { t: [-8, -142], w: 18, b: -4, f: -3 },
      { t: [4, -130], w: 16, b: 3, f: 4 },
      { t: [36, -144], w: 14, b: 4, f: 3 }
    ]
  },
  'wolf-cut': {
    part: [0, -200],
    cap: { top: -204, side: 46, low: -128 },
    back: mirror([{ t: [-56, -100], w: 26, b: -6, f: -6 }, { t: [-58, -128], w: 24, b: -8, f: -6 }, { t: [-52, -162], w: 20, b: -6, f: -5 }]),
    locks: [
      ...mirror([{ t: [-50, -108], w: 16, b: -7, f: -6 }, { t: [-44, -124], w: 16, b: -5, f: -4 }]),
      { t: [-30, -138], w: 18, b: -4, f: -3 },
      { t: [30, -138], w: 18, b: 4, f: 3 },
      { t: [-18, -144], w: 18, b: -2 },
      { t: [18, -144], w: 18, b: 2 },
      { t: [-6, -136], w: 16, b: -1, f: -2 },
      { t: [6, -138], w: 16, b: 1, f: 2 }
    ]
  },
  mullet: {
    part: [-4, -200],
    cap: { top: -203, side: 43, low: -140 },
    back: [
      ...mirror([{ r: [-16, -160], t: [-34, -94], w: 22, b: -5, f: -5 }, { r: [-6, -160], t: [-22, -88], w: 22, b: -3, f: -4 }]),
      ...mirror([{ t: [-46, -160], w: 20, b: -4 }])
    ],
    locks: [
      ...mirror([{ t: [-44, -138], w: 16, b: -4, f: -2 }]),
      { t: [-28, -152], w: 20, b: -3 },
      { t: [-14, -150], w: 22, b: -1, f: 2 },
      { t: [2, -152], w: 22, b: 3, f: 3 },
      { t: [18, -150], w: 22, b: 4, f: 3 },
      { t: [32, -152], w: 18, b: 4 }
    ]
  },


  'emo-fringe': {
    part: [-16, -200],
    cap: { top: -204, side: 46, low: -124 },
    back: mirror([{ t: [-54, -124], w: 26, b: -7, f: -3 }, { t: [-50, -162], w: 22, b: -5 }]),
    locks: [
      ...mirror([{ t: [-48, -116], w: 20, b: -6, f: -4 }]),
      { t: [-36, -144], w: 18, b: -3 },
      { t: [-24, -148], w: 20, b: -1 },
      { t: [-6, -140], w: 24, b: 5, f: 2 },
      { t: [10, -124], w: 26, b: 7, f: 3 },
      { t: [24, -114], w: 26, b: 7, f: 3 },
      { t: [38, -110], w: 22, b: 6, f: 3 }
    ]
  },
  spiky: {
    part: [0, -198],
    cap: { top: -200, side: 43, low: -142 },
    back: fan(-162, 22, [58, 50], 22, [-120, -100, -80, -60, -40, -20, 0, 20, 40, 60, 80, 100, 120]),
    locks: [...mirror([{ t: [-46, -140], w: 16, b: -4, f: -3 }]), ...row([-28, -17, -6, 5, 16, 27], [-150, -156], 16)]
  },

  'crew-cut': {
    part: [0, -199],
    cap: { top: -201, side: 41, low: -144 },
    back: mirror([{ t: [-47, -150], w: 20, b: -5, f: -2 }, { t: [-44, -174], w: 18, b: -4, f: -2 }]),
    locks: [...mirror([{ t: [-42, -144], w: 16, b: -4 }]), ...row([-28, -18, -8, 2, 12, 22, 31], [-160, -156], 16)]
  },
  'slick-back': {
    part: [0, -204],
    cap: { top: -205, side: 40, low: -138 },
    arch: 28,
    back: mirror([{ t: [-46, -158], w: 22, b: -5 }]),
    locks: [
      ...mirror([{ r: [-30, -156], t: [-58, -206], w: 22, b: -6 }, { r: [-16, -164], t: [-32, -234], w: 24, b: -6 }]),
      { r: [0, -168], t: [0, -240], w: 22 }
    ],
    over: [{ r: [-4, -190], t: [8, -150], w: 9, b: 4, f: 3 }]
  },
  'long-straight': {
    part: [0, -203],
    cap: { top: -204, side: 42, low: -128 },
    arch: 32,
    back: mirror([
      { r: [-30, -160], t: [-52, -60], w: 26, b: -3 },
      { r: [-20, -168], t: [-42, -56], w: 26, b: -2 },
      { r: [-8, -172], t: [-28, -62], w: 26, b: -1 }
    ]),
    locks: [
      ...mirror([{ r: [-28, -156], t: [-50, -206], w: 20, b: -5 }, { r: [-14, -164], t: [-24, -232], w: 22, b: -4 }]),
      { r: [0, -166], t: [0, -236], w: 20 }
    ],
    over: [{ r: [4, -168], t: [-2, -122], w: 12, b: -4, f: -2 }]
  },
  'low-tail': {
    part: [0, -200],
    cap: { top: -203, side: 43, low: -128 },
    back: [
      ...mirror([{ t: [-46, -160], w: 22, b: -4 }]),
      // The tail, tied at the nape and swung over to the right side.
      { r: [6, -150], t: [46, -66], w: 26, b: 10, f: 4 },
      { r: [10, -150], t: [54, -80], w: 20, b: 12, f: 6 }
    ],
    locks: [
      ...mirror([{ t: [-44, -106], w: 16, b: -4, f: 2 }]),
      { t: [-26, -148], w: 20, b: -3 },
      { t: [-10, -146], w: 20, b: -1 },
      { t: [8, -140], w: 20, b: 3, f: 2 },
      { t: [24, -146], w: 20, b: 4 }
    ]
  },

  // Korean comma hair: a full fringe whose tips curl back in like commas.
  comma: {
    part: [-6, -200],
    cap: { top: -204, side: 45, low: -132 },
    back: mirror([{ t: [-52, -136], w: 24, b: -6 }, { t: [-48, -168], w: 22, b: -4 }]),
    locks: [
      ...mirror([{ t: [-46, -124], w: 16, b: -6, f: 4 }]),
      { t: [-32, -140], w: 20, b: -6, f: 7 },
      { t: [-17, -137], w: 22, b: -6, f: 8 },
      { t: [-1, -139], w: 22, b: -5, f: 8 },
      { t: [15, -142], w: 22, b: 5, f: -7 },
      { t: [31, -145], w: 20, b: 5, f: -6 }
    ]
  },
  // Two-block: a heavy rounded top and fringe over close-cut sides.
  'two-block': {
    part: [0, -201],
    cap: { top: -208, side: 45, low: -152 },
    back: mirror([{ t: [-44, -150], w: 16, b: -2 }]),
    locks: [
      ...mirror([{ r: [-30, -176], t: [-46, -150], w: 18, b: -5, f: 3 }]),
      { t: [-30, -141], w: 20, b: -4, f: 3 },
      { t: [-15, -138], w: 20, b: -2, f: 3 },
      { t: [0, -137], w: 20, f: 2 },
      { t: [15, -138], w: 20, b: 2, f: -3 },
      { t: [30, -141], w: 20, b: 4, f: -3 }
    ]
  },
  // Pompadour: a tall quiff swept up and back, a roll of hair at the front, forehead bare.
  pompadour: {
    part: [0, -204],
    cap: { top: -212, side: 41, low: -138 },
    arch: 26,
    back: mirror([{ t: [-46, -158], w: 22, b: -5 }]),
    locks: [
      ...mirror([{ r: [-30, -156], t: [-58, -210], w: 22, b: -6 }, { r: [-16, -164], t: [-32, -238], w: 24, b: -6 }]),
      { r: [0, -168], t: [0, -244], w: 22 }
    ],
    // The quiff: a thick roll lifting off the forehead and curling back over the crown.
    over: [
      { r: [-30, -178], t: [18, -222], w: 22, b: -10, f: -4 },
      { r: [-10, -182], t: [34, -208], w: 18, b: -8, f: -5 }
    ]
  },
  // Shaggy: rough layers to the neck, a parted fringe and one stray lock between the eyes.
  shaggy: {
    part: [0, -200],
    cap: { top: -205, side: 47, low: -124 },
    back: mirror([{ t: [-54, -96], w: 24, b: -6, f: -6, wave: 4 }, { t: [-56, -122], w: 24, b: -8, f: -6 }, { t: [-50, -158], w: 22, b: -6, f: -4 }]),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-46, -100], w: 14, b: -6, f: -5, wave: 3 }, { t: [-42, -124], w: 16, b: -6, f: -4 }]),
      ...mirror([{ t: [-27, -137], w: 18, b: -6, f: 4 }, { t: [-11, -146], w: 16, b: -5, f: 3 }]),
      { t: [3, -130], w: 9, b: 2, f: -3 }
    ]
  },
  // Top knot: everything pulled back into a small knot on the crown, two loose strands over the temples.
  'top-knot': {
    part: [0, -204],
    cap: { top: -205, side: 41, low: -136 },
    arch: 28,
    back: mirror([{ t: [-46, -158], w: 22, b: -5 }]),
    locks: [
      ...mirror([{ r: [-30, -156], t: [-58, -206], w: 22, b: -6 }, { r: [-16, -164], t: [-32, -234], w: 24, b: -6 }]),
      { r: [0, -168], t: [0, -240], w: 22 }
    ],
    over: mirror([{ r: [-26, -178], t: [-34, -116], w: 7, b: -4, f: 2, wave: 2 }]),
    ornaments: [{ kind: 'bun', at: [0, -212], r: 12 }]
  },
  // Ronin: rugged shoulder-length hair, the top half tied up, messy fringe.
  ronin: {
    part: [-6, -200],
    cap: { top: -204, side: 46, low: -126 },
    back: mirror([{ r: [-30, -160], t: [-50, -74], w: 24, b: -5, f: -3, wave: 3 }, { r: [-18, -168], t: [-38, -70], w: 24, b: -3, wave: -3 }]),
    locks: [
      ...mirror([{ r: [-36, -166], t: [-43, -102], w: 12, b: -5, f: -3, wave: 3 }]),
      { t: [-28, -140], w: 18, b: -5, f: -3 },
      { t: [-12, -130], w: 14, b: -2, f: 3 },
      { t: [6, -142], w: 18, b: 4, f: 2 },
      { t: [24, -137], w: 18, b: 6, f: 3 }
    ],
    ornaments: [{ kind: 'bun', at: [0, -209], r: 10 }]
  }
}
