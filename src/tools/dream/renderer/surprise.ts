/** Ready colour swatches for the character editor, and a random look for the "surprise me" button. */
import {
  BEARDS, BROW_STYLES, BUILDS_BY_GENDER, BUSTS, CHINS, EARS, EYE_SHAPES, GENDERS, GLASSES, HAIR_BY_GENDER, HEIGHTS, LIPS, NOSES, BOTTOMS_BY_GENDER, SETS_BY_GENDER, SHOES_BY_GENDER, TOPS_BY_GENDER, type Look
} from '../shared/types'

export const SWATCHES = {
  hairColor: ['#1b1a22', '#3b2a22', '#6b4226', '#a8692f', '#e3c07a', '#f1e6c8', '#c9cbd3', '#8c1d2c', '#e8758f', '#7b5cd6', '#3d7be0', '#2fa58f'],
  skin: ['#fde7d6', '#f6d3b8', '#efc29a', '#e0a87e', '#c98b5e', '#a86b43', '#7d4b2e', '#57331f'],
  eyes: ['#1d1420', '#3a2f2a', '#6b4226', '#3f7cc4', '#5fb0d8', '#3f9a5c', '#8f6bd8', '#c2343f', '#e0a030', '#9aa1ad'],
  topColor: ['#f4f1ec', '#2a2a33', '#479fd8', '#1f3a68', '#e58fa8', '#c8384a', '#f2c14e', '#57a773', '#7b5cd6', '#e98a3c', '#8a6a4f', '#bfa7d6'],
  bottomColor: ['#3b4256', '#1f2433', '#5d7ea8', '#2c4f7a', '#e9e2d6', '#8a6a4f', '#4c5c3a', '#7d2e3a', '#d6c3a5', '#e58fa8'],
  shoeColor: ['#ece7df', '#1f1d24', '#7a4b2a', '#c8384a', '#e58fa8', '#f2c14e', '#479fd8', '#9aa1ad'],
  beardColor: ['#1b1a22', '#3b2a22', '#6b4226', '#a8692f', '#c9cbd3', '#f1e6c8'],
  glassesColor: ['#2a1c2e', '#6b4226', '#c9a24a', '#9aa1ad', '#c8384a', '#3d7be0']
} as const

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!
/** True with probability `p`. */
const chance = (p: number) => Math.random() < p

/** A whole new random look. `gender` keeps the given gender (for the narrator); otherwise it is random too. */
export function surpriseLook(gender?: Look['gender']): Look {
  const g = gender ?? pick(GENDERS)
  const female = g === 'female'
  const hair = pick(SWATCHES.hairColor)
  return {
    gender: g,
    height: pick(HEIGHTS),
    build: pick(BUILDS_BY_GENDER[g]),
    bust: pick(BUSTS),
    hair: pick(HAIR_BY_GENDER[g]),
    hairColor: hair,
    skin: pick(SWATCHES.skin),
    eyes: pick(SWATCHES.eyes),
    eyeShape: pick(EYE_SHAPES),
    brows: pick(BROW_STYLES),
    chin: pick(CHINS),
    ears: pick(EARS.filter((e) => e !== 'pointed' || chance(0.2))),
    nose: pick(NOSES),
    mouth: pick(LIPS),
    // Now and then a one-piece outfit instead of a separate top.
    top: SETS_BY_GENDER[g].length && chance(0.2) ? pick<Look['top']>(SETS_BY_GENDER[g]) : pick(TOPS_BY_GENDER[g]),
    bottom: pick(BOTTOMS_BY_GENDER[g]),
    shoes: pick(SHOES_BY_GENDER[g]),
    topColor: pick(SWATCHES.topColor),
    bottomColor: pick(SWATCHES.bottomColor),
    shoeColor: chance(0.5) ? pick(SWATCHES.shoeColor) : undefined,
    extra: 'none',
    beard: female || chance(0.5) ? 'none' : pick(BEARDS.filter((b) => b !== 'none')),
    beardColor: chance(0.7) ? hair : pick(SWATCHES.beardColor),
    glasses: chance(0.7) ? 'none' : pick(GLASSES.filter((x) => x !== 'none')),
    glassesColor: pick(SWATCHES.glassesColor),
    blush: chance(0.6) ? 'on' : 'off'
  }
}
