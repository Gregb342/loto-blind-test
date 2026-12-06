import { describe, expect, it } from 'vitest'
import { generateCards } from './generate'
import { formatDuration, simulateGames } from './simulate'
import type { Track } from './types'

/** 60 tracks, 45 artists: the playlist of the spec's balancing table. */
const tracks: Track[] = Array.from({ length: 60 }, (_, i) => ({ title: `Song ${i}`, artist: `Artist ${i % 45}` }))

describe('simulateGames', () => {
  it('is deterministic for a given seed', () => {
    const cards = generateCards({ tracks, cardCount: 20, seed: 1, format: '4x6', emptyCells: true })
    expect(simulateGames(cards, tracks, 7)).toEqual(simulateGames(cards, tracks, 7))
  })

  it('orders the milestones: quine, then double quine, then full card', () => {
    const cards = generateCards({ tracks, cardCount: 50, seed: 3, format: '3x9', emptyCells: true })
    const { quine, doubleQuine, fullCard } = simulateGames(cards, tracks, 3)
    expect(quine.medianTracks!).toBeLessThanOrEqual(doubleQuine.medianTracks!)
    expect(doubleQuine.medianTracks!).toBeLessThanOrEqual(fullCard.medianTracks!)
    expect(fullCard.medianTracks!).toBeLessThanOrEqual(tracks.length)
  })

  it('always reaches the full card once the whole playlist has played', () => {
    const cards = generateCards({ tracks, cardCount: 5, seed: 4, format: '4x6', emptyCells: false })
    expect(simulateGames(cards, tracks, 4).fullCard.reachedRatio).toBe(1)
  })

  it('stays close to the balancing table of the spec (60 tracks, 50 cards, with empty cells)', () => {
    // Spec medians: 4×6 = 14 / 28 / 46 ; 3×9 = 20 / 35 / 45. Allow a few tracks of margin.
    const expected = {
      '4x6': [14, 28, 46],
      '3x9': [20, 35, 45],
    } as const
    for (const format of ['4x6', '3x9'] as const) {
      const cards = generateCards({ tracks, cardCount: 50, seed: 11, format, emptyCells: true })
      const r = simulateGames(cards, tracks, 11)
      const got = [r.quine.medianTracks!, r.doubleQuine.medianTracks!, r.fullCard.medianTracks!]
      got.forEach((value, i) => expect(Math.abs(value - expected[format][i]), `${format} ${i}: ${got}`).toBeLessThanOrEqual(6))
    }
  })
})

describe('formatDuration', () => {
  it('rounds to the minute and shows hours past 60 min', () => {
    expect(formatDuration(30 * 60)).toBe('30 min')
    expect(formatDuration(20)).toBe('1 min')
    expect(formatDuration(65 * 60)).toBe('1 h 05')
  })
})
