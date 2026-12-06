import { describe, expect, it } from 'vitest'
import { generateCards } from '../generator/generate'
import { findCard, regenerate } from './game-master'
import type { SavedGeneration } from './storage'

const tracks = Array.from({ length: 60 }, (_, i) => ({ title: `Song ${i}`, artist: `Artist ${i % 45}` }))
const generation: SavedGeneration = {
  tracks,
  format: '3x9',
  emptyCells: true,
  cardCount: 40,
  seed: 2026,
  generatedAt: '2026-12-06T16:00:00.000Z',
}

describe('game master screen', () => {
  it('gives back exactly the generated cards', () => {
    const printed = generateCards({ tracks, cardCount: 40, seed: 2026, format: '3x9', emptyCells: true })
    expect(regenerate(generation)).toEqual(printed)
  })

  it('finds a card by its number, and nothing outside the range', () => {
    const cards = regenerate(generation)
    expect(findCard(cards, 12)?.number).toBe(12)
    expect(findCard(cards, 0)).toBeUndefined()
    expect(findCard(cards, 41)).toBeUndefined()
    expect(findCard(cards, 2.5)).toBeUndefined()
  })
})
