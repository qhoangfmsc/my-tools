import { describe, expect, it } from 'vitest'
import { shareView, usedFileIds } from '../src/tools/dream/shared/share'
import type { Dream, Panel } from '../src/tools/dream/shared/types'

const panel = (audio?: Panel['audio']): Panel => ({ back: '', actors: [], front: '', caption: '', lines: [], effect: 'none', audio })
const dream = (over: Partial<Dream> = {}): Dream => ({
  id: 'd', title: 'Mơ', pinned: false, cast: [], createdAt: '2026-12-09T00:00:00Z',
  parts: [{ id: 'p', text: '', images: [], cost: null, stale: false, pages: [{ layout: 'two', panels: [panel({ music: 'file:aaaaaaaa-1', sounds: ['rain-sound', 'file:bbbbbbbb-2'] }), panel({ music: 'calm' })] }] }],
  ...over
})

describe('sharing stories: audio files', () => {
  it('lists only files the story really uses (music for the whole story, music and sounds of each frame)', () => {
    expect([...usedFileIds(dream({ music: 'file:cccccccc-3' }))].sort()).toEqual(['aaaaaaaa-1', 'bbbbbbbb-2', 'cccccccc-3'])
  })
  it('a story using no files gives an empty list', () => {
    expect(shareView(dream({ parts: [] })).files).toEqual([])
  })
  it('sends the story description for the intro page', () => {
    expect(shareView(dream({ note: 'Một giấc mơ về biển' })).description).toBe('Một giấc mơ về biển')
  })
})
