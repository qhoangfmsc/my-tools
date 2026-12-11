export const GENDERS = ['male', 'female'] as const
export const HEIGHTS = ['short', 'medium', 'tall'] as const
export const BUILDS = ['slim', 'medium', 'stocky'] as const
/** Bust size, drawn only on female characters. */
export const BUSTS = ['small', 'medium', 'large'] as const
/** Hairstyles by gender, so the character editor only suggests suitable styles. */
export const HAIR_BY_GENDER = {
  male: ['side-part', 'middle-part', 'textured-crop', 'ivy-league', 'fluffy', 'messy', 'wolf-cut', 'mullet', 'emo-fringe', 'spiky', 'crew-cut', 'slick-back', 'long-straight', 'low-tail'],
  female: ['long', 'hime', 'curtain', 'side-swept', 'wavy', 'curly-long', 'bob', 'wavy-bob', 'layer', 'ponytail', 'pigtails', 'braid', 'bun', 'half-up', 'ancient-bun']
} as const
export const HAIRS = [...HAIR_BY_GENDER.male, ...HAIR_BY_GENDER.female] as const
export const TOPS_BY_GENDER = {
  male: ['tshirt', 'shirt', 'jacket', 'hoodie', 'hiphop', 'korean', 'vest', 'tank-set'],
  female: ['tshirt', 'scoop-dress', 'nightgown', 'deep-v-set', 'gala-gown', 'cardigan', 'croptop', 'hoodie']
} as const
/** Every outfit the app can draw, including retired ones still worn by saved characters. "cloak" is only for AI-created characters in a dream. */
export const TOPS = ['tshirt', 'shirt', 'jacket', 'hoodie', 'hiphop', 'korean', 'vest', 'sporty', 'dress', 'scoop-dress', 'bodycon', 'nightgown', 'tank-set', 'deep-v-set', 'gala-gown', 'skirt', 'cardigan', 'croptop', 'cloak'] as const
/** Outfits the AI may give a new character: the ones offered in the editor, plus the cloak. */
export const NEW_TOPS = [...new Set([...TOPS_BY_GENDER.male, ...TOPS_BY_GENDER.female]), 'cloak'] as const
export const EYE_SHAPES = ['round', 'almond', 'monolid', 'upturned', 'droopy', 'sparkle', 'sharp', 'sleepy', 'cat', 'dot'] as const
export const BROW_STYLES = ['soft', 'arched', 'straight', 'thick', 'thin', 'dot'] as const
export const NOSES = ['small', 'high', 'round', 'button', 'anime', 'pointed'] as const
export const LIPS = ['small', 'wide', 'full', 'cat', 'heart', 'smirk', 'fang', 'pout', 'open'] as const
/** Jaw line: "soft" follows the build, the others are fixed shapes. */
export const CHINS = ['soft', 'v', 'round', 'square'] as const
export const EARS = ['round', 'small', 'big', 'pointed'] as const
export const EXTRAS = ['none', 'goggles', 'hat', 'horns', 'cat-ears', 'wings'] as const
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'chinstrap', 'long'] as const
export const GLASSES = ['none', 'rounded', 'round', 'square', 'cat-eye', 'sunglasses'] as const
export const BLUSHES = ['on', 'off'] as const
export const POSES = ['stand', 'sit', 'lie', 'run', 'fly', 'fall', 'point', 'wave', 'jump', 'kneel', 'roll', 'hold-head', 'hands-up', 'dance',
  'sneak', 'sprint', 'arms-wide', 'reach', 'sit-floor', 'lie-prone', 'think', 'cover-face', 'hands-on-hips', 'arms-crossed', 'bow', 'kick', 'punch', 'hug', 'refuse', 'tiptoe', 'resolve', 'meditate', 'collapse', 'dejected', 'strain', 'tilt-head'] as const
export const FACES = ['normal', 'happy', 'scared', 'sad', 'angry', 'surprised', 'closed', 'pain', 'cry', 'cool', 'laugh', 'sob', 'dizzy', 'love', 'shy', 'sleepy', 'wink', 'tongue', 'doubt', 'blank', 'pleading', 'sly',
  'meme-smirk', 'meme-snicker', 'meme-disgust', 'meme-puzzled', 'meme-dazed', 'furious', 'hatred', 'scornful', 'fierce', 'despair', 'gritted'] as const
/** Action poses: each body part moves for a few beats then rests, repeating. Separate from the still poses `POSES`. */
export const ACTS = ['talk', 'phone', 'nod', 'shake-head', 'look-around', 'doze', 'wave-hello', 'clap', 'shrug', 'giggle', 'cheer', 'stomp', 'punch-rapid', 'sway', 'sigh'] as const
/** Looping motion of the whole body while the frame is showing. */
export const MOVES = ['still', 'jump', 'roll', 'shiver', 'dance', 'dash', 'fly'] as const
/** [middle joint, end of limb] of the left and right sides, on a character 200 tall. */
export type Limbs = [[[number, number], [number, number]], [[number, number], [number, number]]]
export const BUBBLES = ['say', 'shout', 'think', 'whisper'] as const
export const EFFECTS = ['none', 'shake', 'zoom', 'rain', 'snow', 'speed', 'flash', 'dark', 'blur'] as const
/** The ambience of a frame, deciding the background music. */
export const MOODS = ['calm', 'happy', 'sad', 'scared', 'tense', 'mystic'] as const
/** Sound effects the app can synthesise. "rain" and "wind" last the whole frame, the others sound once. */
export const SOUNDS = ['rain', 'wind', 'thunder', 'water', 'whoosh', 'thud', 'heartbeat', 'footsteps', 'knock', 'creak', 'bell', 'sparkle', 'meow', 'dog', 'bird', 'growl'] as const
export type Mood = (typeof MOODS)[number]
export type Sound = (typeof SOUNDS)[number]
export const MODELS = ['haiku', 'sonnet', 'opus'] as const

export interface Look {
  gender: (typeof GENDERS)[number]
  height: (typeof HEIGHTS)[number]
  build: (typeof BUILDS)[number]
  bust: (typeof BUSTS)[number]
  hair: (typeof HAIRS)[number]
  hairColor: string
  skin: string
  eyes: string
  eyeShape: (typeof EYE_SHAPES)[number]
  brows: (typeof BROW_STYLES)[number]
  chin: (typeof CHINS)[number]
  ears: (typeof EARS)[number]
  nose: (typeof NOSES)[number]
  mouth: (typeof LIPS)[number]
  top: (typeof TOPS)[number]
  topColor: string
  bottomColor: string
  /** Horns, wings… only the AI uses them for dream characters; self-created characters are always "none". */
  extra: (typeof EXTRAS)[number]
  beard: (typeof BEARDS)[number]
  beardColor: string
  glasses: (typeof GLASSES)[number]
  /** Frame colour. */
  glassesColor: string
  /** Blush. */
  blush: (typeof BLUSHES)[number]
}

export const DEFAULT_LOOK: Look = {
  gender: 'male', height: 'medium', build: 'medium', bust: 'medium', hair: 'side-part', hairColor: '#2b2b33', skin: '#f6d3b8', eyes: '#3a2f2a',
  eyeShape: 'round', brows: 'soft', chin: 'soft', ears: 'round', nose: 'small', mouth: 'small', top: 'tshirt', topColor: '#479fd8', bottomColor: '#3b4256', extra: 'none',
  beard: 'none', beardColor: '#2b2b33', glasses: 'none', glassesColor: '#2a1c2e', blush: 'on'
}

/** The narrator's character: always present, cannot be deleted. */
export const ME = 'me'

export interface Role {
  id: string
  name: string
  look: Look
  /** A character drawn from a photo: a ready-drawn SVG replaces `look`, not adjustable. */
  art?: string
  /** Short description of a character drawn from a photo, so the story artist knows what it is. */
  about?: string
}
/** The picture of a character Claude just drew from a photo. */
export interface Portrait { art: string; about: string }
export interface Actor { who: string; x: number; y: number; h: number; pose: (typeof POSES)[number]; face: (typeof FACES)[number]; flip: boolean; out?: boolean
  /** Places limbs freely instead of a built-in pose: [elbow, hand] and [knee, ankle]. */
  arms?: Limbs
  legs?: Limbs
  /** Rotates the whole body, degrees. */
  spin?: number
  move?: (typeof MOVES)[number]
  /** Action pose; if present it replaces the limbs of `pose`. */
  act?: (typeof ACTS)[number]
  /** Only for characters drawn from photos: the picture redrawn to match this frame's pose and expression. */
  art?: string
}
export interface Line { who: string; text: string; x: number; y: number; kind?: (typeof BUBBLES)[number] }
/** A frame's text hand-edited by the user. */
export interface PanelText { caption: string; lines: Line[]; sfx: Sfx[] }
/** Big onomatopoeia, like "BOOM!", "THUMP THUMP". */
export interface Sfx { text: string; x: number; y: number; size: number; angle: number; color: string }
export interface Panel {
  back: string
  actors: Actor[]
  front: string
  caption: string
  lines: Line[]
  effect: (typeof EFFECTS)[number]
  /** A shape spilling outside the frame (a creature or object lunging out). Stories drawn earlier do not have it. */
  out?: string
  sfx?: Sfx[]
  /** Stories drawn earlier lack these two fields: the app guesses from expression, effect and onomatopoeia. */
  mood?: Mood
  sounds?: Sound[]
  /** Adjusted by the user; any section left empty stays automatic. */
  audio?: PanelAudio
  /** Changes the page background colour from this frame ("#rrggbb"), lasting until the next frame that changes colour. */
  paper?: string
}
/**
 * `music`: starts a music segment from this frame, lasting to the next segment ("off", "auto", an ambience or "file:<id>").
 * `sounds`: names of built-in sounds or "file:<id>". `hold`: seconds to pause on the frame when auto-playing.
 */
export interface PanelAudio { music?: string; sounds?: string[]; hold?: number }
/** Audio file the user brought in, usable for both background music and sound effects. */
export interface SoundFile { id: string; name: string }
export interface Page { layout: string; panels: Panel[] }

export interface DreamImage { id: string; note: string }
export interface Cost {
  input: number
  output: number
  /**
   * Percentage points of the 5-hour session added while drawing; null if unreadable. Old records have a `percent` field
   * that measured wrongly (always 0), so it is no longer used.
   */
  session?: number | null
}
export interface Part {
  id: string
  text: string
  images: DreamImage[]
  pages: Page[]
  /** Appearance at drawing time, so editing a character later does not change old stories. */
  looks?: Role[]
  cost: Cost | null
  /** My characters tagged for this part; empty means only "Me". */
  who?: string[]
  /** The narration or photos changed since the last drawing. */
  stale: boolean
}
export interface Dream {
  id: string
  title: string
  /** Story description: shown to guests on the share page, not sent to the artist. */
  note?: string
  pinned: boolean
  /** Id of the cover image (a shrunken JPEG); if empty the app logo is used. */
  cover?: string
  parts: Part[]
  cast: Role[]
  /** Music of the story's first segment; if empty it changes with the scene. */
  music?: string
  createdAt: string
}

export interface Settings {
  me: Look
  /** Other characters the user created (wife, friends…). */
  others: Role[]
  model: (typeof MODELS)[number]
  /** Background music and sound effects when reading the story. */
  sound: boolean
  files: SoundFile[]
}
export const DEFAULT_SETTINGS: Settings = { me: DEFAULT_LOOK, others: [], model: 'sonnet', sound: true, files: [] }

export const LIMITS = { title: 120, text: 6000, parts: 40, images: 4, note: 200, imageChars: 2_000_000, fix: 500, characters: 30, name: 40, files: 40, fileBytes: 20 * 1024 * 1024, panelSounds: 4, description: 2000, art: 30_000, about: 200, redraw: 24, holdMin: 1, holdMax: 60 }
