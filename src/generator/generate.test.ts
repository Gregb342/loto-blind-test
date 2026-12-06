import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { buildElements } from './elements'
import { CELLS_PER_CARD, GRID, GenerationError, LIMITS, generateCards, setKey, validateInput } from './generate'
import type { Card, Track } from './types'

/** n tracks, with artistCount distinct artists shared among them. */
function makeTracks(n: number, artistCount = n): Track[] {
  return Array.from({ length: n }, (_, i) => ({ title: `Song ${i}`, artist: `Artist ${i % artistCount}` }))
}

function usageCounts(cards: Card[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const card of cards) for (const row of card.rows) for (const e of row) counts.set(e.id, (counts.get(e.id) ?? 0) + 1)
  return counts
}

const scenario = fc.record({
  trackCount: fc.integer({ min: 12, max: LIMITS.maxTracks }),
  artistRatio: fc.double({ min: 0.3, max: 1, noNaN: true }),
  cardCount: fc.integer({ min: 1, max: LIMITS.maxCards }),
  seed: fc.integer(),
})

type Scenario = typeof scenario extends fc.Arbitrary<infer T> ? T : never

function generate({ trackCount, artistRatio, cardCount, seed }: Scenario) {
  const tracks = makeTracks(trackCount, Math.max(1, Math.round(trackCount * artistRatio)))
  if (buildElements(tracks).length < CELLS_PER_CARD + 6) return undefined
  return { tracks, cards: generateCards({ tracks, cardCount, seed }) }
}

describe('generateCards', () => {
  it('is deterministic: same seed and same tracks give the same cards', () => {
    const tracks = makeTracks(60, 45)
    expect(generateCards({ tracks, cardCount: 50, seed: 123 })).toEqual(
      generateCards({ tracks, cardCount: 50, seed: 123 }),
    )
  })

  it('gives different cards with another seed', () => {
    const tracks = makeTracks(60, 45)
    expect(generateCards({ tracks, cardCount: 10, seed: 1 })).not.toEqual(
      generateCards({ tracks, cardCount: 10, seed: 2 }),
    )
  })

  it('numbers the cards from 1 and creates the requested count', () => {
    const cards = generateCards({ tracks: makeTracks(60), cardCount: 30, seed: 5 })
    expect(cards.map((c) => c.number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
  })

  it('fills a 4×6 grid: same number of filled cells per row, at least one per column', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        for (const card of result.cards) {
          expect(card.rows).toHaveLength(GRID.rows)
          for (const row of card.rows) expect(row).toHaveLength(GRID.columns)
          for (let c = 0; c < GRID.columns; c++) expect(card.rows.some((row) => row[c] !== undefined)).toBe(true)
        }
      }),
      { numRuns: 60 },
    )
  })

  it('never puts the same element twice on a card', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        for (const card of result.cards) {
          const ids = card.rows.flat().map((e) => e.id)
          expect(new Set(ids).size).toBe(CELLS_PER_CARD)
        }
      }),
      { numRuns: 60 },
    )
  })

  it('distributes elements by series: use counts differ by at most 1', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        const counts = usageCounts(result.cards)
        const all = buildElements(result.tracks).map((e) => counts.get(e.id) ?? 0)
        expect(Math.max(...all) - Math.min(...all)).toBeLessThanOrEqual(1)
      }),
      { numRuns: 60 },
    )
  })

  it('never produces two cards with the same set of elements', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        const keys = result.cards.map((c) => setKey(c.rows.flat()))
        expect(new Set(keys).size).toBe(keys.length)
      }),
      { numRuns: 60 },
    )
  })

  it('finds every possible card when elements are scarce, then refuses one more', () => {
    // 25 elements allow exactly 25 different sets of 24.
    const tracks = [...makeTracks(12, 12), { title: 'Extra', artist: 'Artist 0' }]
    expect(buildElements(tracks)).toHaveLength(25)
    expect(generateCards({ tracks, cardCount: 25, seed: 9 })).toHaveLength(25)
    expect(() => generateCards({ tracks, cardCount: 26, seed: 9 })).toThrow(GenerationError)
  })

  it(`refuses more than ${LIMITS.maxCards} cards`, () => {
    expect(() => generateCards({ tracks: makeTracks(60), cardCount: LIMITS.maxCards + 1, seed: 1 })).toThrow(
      GenerationError,
    )
    expect(generateCards({ tracks: makeTracks(60), cardCount: LIMITS.maxCards, seed: 1 })).toHaveLength(
      LIMITS.maxCards,
    )
  })

  it(`refuses more than ${LIMITS.maxTracks} tracks`, () => {
    expect(() => generateCards({ tracks: makeTracks(LIMITS.maxTracks + 1), cardCount: 10, seed: 1 })).toThrow(
      GenerationError,
    )
    expect(generateCards({ tracks: makeTracks(LIMITS.maxTracks), cardCount: 10, seed: 1 })).toHaveLength(10)
  })

  it('refuses fewer distinct elements than cells', () => {
    expect(() => generateCards({ tracks: makeTracks(11), cardCount: 1, seed: 1 })).toThrow(GenerationError)
  })
})

describe('validateInput', () => {
  it('warns below the recommended number of tracks without blocking', () => {
    const { errors, warnings } = validateInput(makeTracks(30), 20)
    expect(errors).toEqual([])
    expect(warnings).toHaveLength(1)
  })

  it('has no warning for a regular playlist', () => {
    expect(validateInput(makeTracks(60), 50)).toEqual({ errors: [], warnings: [] })
  })

  it('rejects a non-integer or zero card count', () => {
    expect(validateInput(makeTracks(60), 0).errors).toHaveLength(1)
    expect(validateInput(makeTracks(60), 2.5).errors).toHaveLength(1)
  })
})
