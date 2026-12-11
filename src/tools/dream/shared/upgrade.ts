/**
 * Upgrades stored dreams and settings written when the character options, poses, sounds and layouts still had
 * accent-less Vietnamese names, and looks using hairstyles since retired. Every old name maps to a current one; a current name passes through,
 * so running it again changes nothing. This file is the only place that may still contain the old names.
 */
type Raw = Record<string, unknown>
const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Old name → new name, per field (the same old word can mean different things in different fields). */
export const LEGACY = {
  gender: { nam: 'male', nu: 'female' },
  height: { thap: 'short', vua: 'medium', cao: 'tall' },
  build: { manh: 'slim', vua: 'medium', dam: 'stocky' },
  hair: {
    xoan: 'fluffy', ngan: 'messy', dung: 'slick-back', troc: 'crew-cut', 'uon-song': 'wavy', dai: 'long', 'duoi-ngua': 'ponytail', 'hai-bim': 'pigtails', bui: 'bun',
    // Retired male styles, each moved to the closest style still drawn.
    curly: 'fluffy', undercut: 'textured-crop', quiff: 'slick-back', pompadour: 'slick-back', buzz: 'crew-cut', bald: 'crew-cut',
    comma: 'side-part', 'two-block': 'textured-crop', shaggy: 'messy', 'center-fringe': 'wolf-cut', mushroom: 'ivy-league',
    wolf: 'layer', pixie: 'bob', 'twin-buns': 'bun', 'ancient-flow': 'ancient-bun'
  },
  top: { 'ao-thun': 'tshirt', 'so-mi': 'shirt', khoac: 'jacket', 'han-quoc': 'korean', 'the-thao': 'sporty', vay: 'dress', 'chan-vay': 'skirt', 'ao-choang': 'cloak', 'plunge-set': 'nightgown' },
  eyeShape: { tron: 'round', 'hanh-nhan': 'almond', 'mot-mi': 'monolid', xech: 'upturned', cup: 'droopy' },
  nose: { nho: 'small', cao: 'high', tron: 'round' },
  mouth: { nho: 'small', rong: 'wide', day: 'full', meo: 'cat' },
  extra: { khong: 'none', kinh: 'goggles', non: 'hat', sung: 'horns', 'tai-meo': 'cat-ears', canh: 'wings' },
  beard: { khong: 'none', 'lun-phun': 'stubble', ria: 'mustache', de: 'goatee', 'quai-non': 'chinstrap', dai: 'long' },
  glasses: { khong: 'none', 'bo-goc': 'rounded', tron: 'round', vuong: 'square', 'mat-meo': 'cat-eye', ram: 'sunglasses' },
  blush: { co: 'on', khong: 'off' },
  pose: { dung: 'stand', ngoi: 'sit', nam: 'lie', chay: 'run', bay: 'fly', nga: 'fall', chi: 'point', 'vay-tay': 'wave', nhay: 'jump', quy: 'kneel', lan: 'roll', 'om-dau': 'hold-head', 'gio-tay': 'hands-up', 'nhay-mua': 'dance', 'len-lut': 'sneak', 'chay-nhanh': 'sprint', 'dang-tay': 'arms-wide', 'voi-tay': 'reach', 'ngoi-bet': 'sit-floor', 'nam-sap': 'lie-prone', 'suy-nghi': 'think', 'che-mat': 'cover-face', 'chong-nanh': 'hands-on-hips', 'khoanh-tay': 'arms-crossed', 'cui-chao': 'bow', da: 'kick', dam: 'punch', om: 'hug', 'tu-choi': 'refuse', 'nhon-chan': 'tiptoe', 'quyet-tam': 'resolve', 'ngoi-thien': 'meditate', 'guc-nga': 'collapse', 'that-vong': 'dejected', 'gong-suc': 'strain', 'nghieng-dau': 'tilt-head' },
  face: { 'binh-thuong': 'normal', vui: 'happy', so: 'scared', buon: 'sad', gian: 'angry', 'ngac-nhien': 'surprised', nham: 'closed', dau: 'pain', khoc: 'cry', ngau: 'cool', 'cuoi-lon': 'laugh', 'khoc-to': 'sob', choang: 'dizzy', yeu: 'love', 'xau-ho': 'shy', 'buon-ngu': 'sleepy', 'nhay-mat': 'wink', 'le-luoi': 'tongue', 'nghi-ngo': 'doubt', do: 'blank', 'long-lanh': 'pleading', 'gian-xao': 'sly', 'meme-dieu': 'meme-smirk', 'meme-cuoi-khay': 'meme-snicker', 'meme-che': 'meme-disgust', 'meme-kho-hieu': 'meme-puzzled', 'meme-ngao': 'meme-dazed', 'tuc-dien': 'furious', 'cam-thu': 'hatred', 'khinh-bi': 'scornful', 'hung-huc': 'fierce', 'chan-nan': 'despair', 'nghien-rang': 'gritted' },
  act: { 'noi-chuyen': 'talk', 'bam-dien-thoai': 'phone', 'gat-dau': 'nod', 'lac-dau': 'shake-head', 'ngo-quanh': 'look-around', 'ngu-gat': 'doze', 'vay-chao': 'wave-hello', 'vo-tay': 'clap', 'nhun-vai': 'shrug', 'cuoi-rung': 'giggle', 'nhay-mung': 'cheer', 'giam-chan': 'stomp', 'dam-lien-tuc': 'punch-rapid', 'lac-hong': 'sway', 'tho-dai': 'sigh' },
  move: { yen: 'still', nhay: 'jump', lan: 'roll', run: 'shiver', lac: 'dance', chay: 'dash', bay: 'fly' },
  bubble: { noi: 'say', het: 'shout', nghi: 'think', 'thi-tham': 'whisper' },
  effect: { khong: 'none', rung: 'shake', mua: 'rain', tuyet: 'snow', 'toc-do': 'speed', chop: 'flash', toi: 'dark', mo: 'blur' },
  mood: { yen: 'calm', vui: 'happy', buon: 'sad', so: 'scared', 'gay-can': 'tense', 'ky-ao': 'mystic' },
  sound: { mua: 'rain', gio: 'wind', sam: 'thunder', nuoc: 'water', vut: 'whoosh', ram: 'thud', tim: 'heartbeat', buoc: 'footsteps', 'go-cua': 'knock', ket: 'creak', chuong: 'bell', 'lap-lanh': 'sparkle', meo: 'meow', cho: 'dog', chim: 'bird', gam: 'growl' },
  layout: { mot: 'one', hai: 'two', ba: 'three', 'ba-xien': 'three-slanted', 'bon-o': 'four-grid', nam: 'five', 'bon-kich-tinh': 'four-dramatic', 'doc-nghieng': 'four-strips', 'zic-zac': 'six-zigzag' },
  motion: { bay: 'float', troi: 'drift', nhap: 'pulse', quay: 'spin', lac: 'sway' }
} as const
const MUSIC: Record<string, string> = { tat: 'off', 'tu-dong': 'auto' }
const NARRATOR = 'toi'
const ROLE_PREFIX = 'nv-'
const CLASS_ATTRIBUTE = /\bclass=(['"])(bay|troi|nhap|quay|lac)\1/g

type Field = keyof typeof LEGACY
const rename = (field: Field, value: unknown): unknown => (typeof value === 'string' ? ((LEGACY[field] as Record<string, string>)[value] ?? value) : value)
const renameList = (field: Field, value: unknown): unknown => (Array.isArray(value) ? value.map((x) => rename(field, x)) : value)
/** Built-in sounds and ambiences are renamed; "file:<id>" references stay. */
const renameAudio = (value: unknown, field: 'sound' | 'mood'): unknown => (typeof value === 'string' && !value.startsWith('file:') ? (MUSIC[value] ?? rename(field, value)) : value)

const upgradeRoleId = (id: unknown): unknown =>
  id === NARRATOR ? 'me' : typeof id === 'string' && id.startsWith(ROLE_PREFIX) ? `role-${id.slice(ROLE_PREFIX.length)}` : id

const upgradeSvg = (svg: unknown): unknown => (typeof svg === 'string' ? svg.replace(CLASS_ATTRIBUTE, (_, quote: string, name: string) => `class=${quote}${LEGACY.motion[name as keyof typeof LEGACY.motion]}${quote}`) : svg)

function each(value: unknown, change: (item: Raw) => void) {
  if (Array.isArray(value)) for (const item of value) if (isRaw(item)) change(item)
}

function upgradeLook(look: unknown): unknown {
  if (!isRaw(look)) return look
  const fields: [Field, string][] = [['gender', 'gender'], ['height', 'height'], ['build', 'build'], ['hair', 'hair'], ['top', 'top'], ['eyeShape', 'eyeShape'], ['nose', 'nose'], ['mouth', 'mouth'], ['extra', 'extra'], ['beard', 'beard'], ['glasses', 'glasses'], ['blush', 'blush']]
  const next: Raw = { ...look }
  for (const [field, key] of fields) if (key in next) next[key] = rename(field, next[key])
  return next
}

function upgradeRole(role: unknown): unknown {
  if (!isRaw(role)) return role
  return { ...role, id: upgradeRoleId(role.id), ...('look' in role && { look: upgradeLook(role.look) }) }
}

function upgradePanel(panel: Raw) {
  for (const key of ['back', 'front', 'out']) if (key in panel) panel[key] = upgradeSvg(panel[key])
  if ('effect' in panel) panel.effect = rename('effect', panel.effect)
  if ('mood' in panel) panel.mood = rename('mood', panel.mood)
  if ('sounds' in panel) panel.sounds = renameList('sound', panel.sounds)
  each(panel.actors, (actor) => {
    actor.who = upgradeRoleId(actor.who)
    actor.pose = rename('pose', actor.pose)
    actor.face = rename('face', actor.face)
    if ('act' in actor) actor.act = rename('act', actor.act)
    if ('move' in actor) actor.move = rename('move', actor.move)
    if ('art' in actor) actor.art = upgradeSvg(actor.art)
  })
  each(panel.lines, (line) => {
    line.who = upgradeRoleId(line.who)
    if ('kind' in line) line.kind = rename('bubble', line.kind)
  })
  if (isRaw(panel.audio)) {
    const audio = panel.audio
    if ('music' in audio) audio.music = renameAudio(audio.music, 'mood')
    if (Array.isArray(audio.sounds)) audio.sounds = audio.sounds.map((x) => renameAudio(x, 'sound'))
  }
}

function upgradePart(part: Raw) {
  each(part.pages, (page) => {
    page.layout = rename('layout', page.layout)
    each(page.panels, upgradePanel)
  })
  if (Array.isArray(part.looks)) part.looks = part.looks.map(upgradeRole)
  if (Array.isArray(part.who)) part.who = part.who.map(upgradeRoleId)
}

/** The JSON body of a stored dream (`parts`, `cast`, `music`…), changed in place and returned. */
export function upgradeDreamData<T extends object>(data: T): T {
  const raw = data as Raw
  each(raw.parts, upgradePart)
  if (Array.isArray(raw.cast)) raw.cast = raw.cast.map(upgradeRole)
  if ('music' in raw) raw.music = renameAudio(raw.music, 'mood')
  // The separate share introduction (`blurb`) merged into the story description (`note`).
  if ('blurb' in raw) {
    if (!raw.note && typeof raw.blurb === 'string') raw.note = raw.blurb
    delete raw.blurb
  }
  return data
}

/** Stored settings: the narrator's look and the characters the user created. */
export function upgradeSettings(stored: unknown): unknown {
  if (!isRaw(stored)) return stored
  return { ...stored, ...('me' in stored && { me: upgradeLook(stored.me) }), ...(Array.isArray(stored.others) && { others: stored.others.map(upgradeRole) }) }
}
