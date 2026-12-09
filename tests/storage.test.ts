import { describe, expect, it } from 'vitest'
import { fileOwner, readableSize, settingOwner, tableOwner } from '../src/core/shared/storage'

const ids = ['voice-assistant', 'interview', 'compose', 'dream', 'garden', 'aptis']

describe('storage per mini app: recognising the data owner', () => {
  it('settings keyed <id> or <id>-…, a shared key belongs to nobody', () => {
    expect(settingOwner('garden', ids)).toBe('garden')
    expect(settingOwner('garden-remind', ids)).toBe('garden')
    expect(settingOwner('voice-assistant', ids)).toBe('voice-assistant')
    expect(settingOwner('core', ids)).toBeNull()
    expect(settingOwner('gardening', ids)).toBeNull()
  })
  it('data folders by the <id>- prefix', () => {
    expect(fileOwner('compose-media', ids)).toBe('compose')
    expect(fileOwner('dream-images', ids)).toBe('dream')
    expect(fileOwner('models', ids)).toBeNull()
    expect(fileOwner('Cache', ids)).toBeNull()
  })
  it('tables by the first word of the id, a shared or old table belongs to nobody', () => {
    expect(tableOwner('VoiceSession', ids)).toBe('voice-assistant')
    expect(tableOwner('InterviewCv', ids)).toBe('interview')
    expect(tableOwner('DreamEntry', ids)).toBe('dream')
    expect(tableOwner('AppSetting', ids)).toBeNull()
    expect(tableOwner('EnglishLesson', ids)).toBeNull()
    expect(tableOwner('Dreamy', ids)).toBeNull()
  })
})

describe('storage: how it is shown', () => {
  it('the same Finder style as in Settings (1 GB = 1000 MB)', () => {
    expect(readableSize(1_090_000_000)).toBe('1,09 GB')
    expect(readableSize(478_000_000)).toBe('478 MB')
    expect(readableSize(3_500_000)).toBe('3,5 MB')
    expect(readableSize(339_000)).toBe('339 KB')
    expect(readableSize(287)).toBe('287 B')
  })
})
