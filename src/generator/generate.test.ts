import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { buildElements } from './elements'
import { GenerationError, LIMITS, combinationsAtMost, generateCards, setKey, validateInput, type GridSettings } from './generate'
import { filledCellCount, gridLayout } from './layout'
import type { Card, Track } from './types'

/** n tracks, with artistCount distinct artists shared among them. */
function makeTracks(n: number, artistCount = n): Track[] {
  return Array.from({ length: n }, (_, i) => ({ title: `Song ${i}`, artist: `Artist ${i % artistCount}` }))
}

function usageCounts(cards: Card[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const card of cards)
    for (const row of card.rows) for (const e of row) if (e) counts.set(e.id, (counts.get(e.id) ?? 0) + 1)
  return counts
}

const GRIDS: GridSettings[] = [
  { format: '4x6', emptyCells: false },
  { format: '4x6', emptyCells: true },
  { format: '3x9', emptyCells: false },
  { format: '3x9', emptyCells: true },
]
const FULL_4X6: GridSettings = { format: '4x6', emptyCells: false }

const scenario = fc.record({
  grid: fc.constantFrom(...GRIDS),
  trackCount: fc.integer({ min: 12, max: LIMITS.maxTracks }),
  artistRatio: fc.double({ min: 0.3, max: 1, noNaN: true }),
  cardCount: fc.integer({ min: 1, max: LIMITS.maxCards }),
  seed: fc.integer(),
})

type Scenario = typeof scenario extends fc.Arbitrary<infer T> ? T : never

function generate({ grid, trackCount, artistRatio, cardCount, seed }: Scenario) {
  const tracks = makeTracks(trackCount, Math.max(1, Math.round(trackCount * artistRatio)))
  if (buildElements(tracks).length < filledCellCount(gridLayout(grid.format, grid.emptyCells)) + 6) return undefined
  return { grid, tracks, cards: generateCards({ tracks, cardCount, seed, ...grid }) }
}

const label = (g: GridSettings) => `${g.format} ${g.emptyCells ? 'avec' : 'sans'} cases vides`

describe('generateCards', () => {
  it.each(GRIDS)('is deterministic: same seed and same tracks give the same cards ($format, empty: $emptyCells)', (grid) => {
    const tracks = makeTracks(60, 45)
    expect(generateCards({ tracks, cardCount: 50, seed: 123, ...grid })).toEqual(
      generateCards({ tracks, cardCount: 50, seed: 123, ...grid }),
    )
  })

  it('gives different cards with another seed', () => {
    const tracks = makeTracks(60, 45)
    expect(generateCards({ tracks, cardCount: 10, seed: 1, ...FULL_4X6 })).not.toEqual(
      generateCards({ tracks, cardCount: 10, seed: 2, ...FULL_4X6 }),
    )
  })

  it('numbers the cards from 1 and creates the requested count', () => {
    const cards = generateCards({ tracks: makeTracks(60), cardCount: 30, seed: 5, ...FULL_4X6 })
    expect(cards.map((c) => c.number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
  })

  it('has the grid size of its format, the same filled count per row and at least one filled cell per column', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        const layout = gridLayout(s.grid.format, s.grid.emptyCells)
        for (const card of result.cards) {
          expect(card.rows, label(s.grid)).toHaveLength(layout.rows)
          for (const row of card.rows) {
            expect(row).toHaveLength(layout.columns)
            expect(row.filter((e) => e !== null)).toHaveLength(layout.filledPerRow)
          }
          for (let c = 0; c < layout.columns; c++) expect(card.rows.some((row) => row[c] !== null)).toBe(true)
        }
      }),
      { numRuns: 80 },
    )
  })

  it('never puts the same element twice on a card', () => {
    fc.assert(
      fc.property(scenario, (s) => {
        const result = generate(s)
        if (!result) return
        const cells = filledCellCount(gridLayout(s.grid.format, s.grid.emptyCells))
        for (const card of result.cards) {
          const ids = card.rows.flat().flatMap((e) => (e ? [e.id] : []))
          expect(new Set(ids).size).toBe(cells)
        }
      }),
      { numRuns: 80 },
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
      { numRuns: 80 },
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
      { numRuns: 80 },
    )
  })

  it('keeps the J1 cards: a full 4×6 grid gives the same cards as before for a given seed', () => {
    const cards = generateCards({ tracks: makeTracks(60, 45), cardCount: 2, seed: 42, ...FULL_4X6 })
    expect(cards.flatMap((c) => c.rows.flat()).every((e) => e !== null)).toBe(true)
    expect(cards[0].rows[0].map((e) => e!.label)).toEqual(['Artist 2', 'Song 40', 'Artist 9', 'Song 39', 'Artist 0', 'Song 16'])
  })

  it('finds every possible card when elements are scarce, then refuses one more', () => {
    // 25 elements allow exactly 25 different sets of 24.
    const tracks = [...makeTracks(12, 12), { title: 'Extra', artist: 'Artist 0' }]
    expect(buildElements(tracks)).toHaveLength(25)
    expect(generateCards({ tracks, cardCount: 25, seed: 9, ...FULL_4X6 })).toHaveLength(25)
    expect(() => generateCards({ tracks, cardCount: 26, seed: 9, ...FULL_4X6 })).toThrow(GenerationError)
  })

  it(`refuses more than ${LIMITS.maxCards} cards`, () => {
    for (const grid of GRIDS) {
      expect(() => generateCards({ tracks: makeTracks(60), cardCount: LIMITS.maxCards + 1, seed: 1, ...grid })).toThrow(
        GenerationError,
      )
      expect(generateCards({ tracks: makeTracks(60), cardCount: LIMITS.maxCards, seed: 1, ...grid })).toHaveLength(
        LIMITS.maxCards,
      )
    }
  })

  it(`refuses more than ${LIMITS.maxTracks} tracks`, () => {
    expect(() =>
      generateCards({ tracks: makeTracks(LIMITS.maxTracks + 1), cardCount: 10, seed: 1, ...FULL_4X6 }),
    ).toThrow(GenerationError)
    expect(generateCards({ tracks: makeTracks(LIMITS.maxTracks), cardCount: 10, seed: 1, ...FULL_4X6 })).toHaveLength(
      10,
    )
  })

  it('refuses fewer distinct elements than filled cells', () => {
    expect(() => generateCards({ tracks: makeTracks(11), cardCount: 1, seed: 1, ...FULL_4X6 })).toThrow(GenerationError)
    // 14 elements: too few even for 15 filled cells of a 3×9 with empty cells.
    expect(() => generateCards({ tracks: makeTracks(7), cardCount: 1, seed: 1, format: '3x9', emptyCells: true })).toThrow(
      GenerationError,
    )
    expect(generateCards({ tracks: makeTracks(8), cardCount: 1, seed: 1, format: '3x9', emptyCells: true })).toHaveLength(1)
  })
})

describe('validateInput', () => {
  it('warns below the recommended number of tracks without blocking', () => {
    const { errors, warnings } = validateInput(makeTracks(30), 20, FULL_4X6)
    expect(errors).toEqual([])
    expect(warnings).toHaveLength(1)
  })

  it('has no warning for a regular playlist', () => {
    for (const grid of GRIDS) expect(validateInput(makeTracks(60), 50, grid)).toEqual({ errors: [], warnings: [] })
  })

  it('rejects a non-integer or zero card count', () => {
    expect(validateInput(makeTracks(60), 0, FULL_4X6).errors).toHaveLength(1)
    expect(validateInput(makeTracks(60), 2.5, FULL_4X6).errors).toHaveLength(1)
  })

  it('checks feasibility: refuses more cards than there are distinct sets', () => {
    // 13 tracks = 26 elements; C(26, 24) = 325 sets, C(26, 27) = 0.
    const tracks = makeTracks(13)
    expect(validateInput(tracks, 100, FULL_4X6).errors).toEqual([])
    expect(validateInput(tracks, 1, { format: '3x9', emptyCells: false }).errors).toHaveLength(1)
    // 25 elements: exactly 25 sets of 24.
    const scarce = [...makeTracks(12, 12), { title: 'Extra', artist: 'Artist 0' }]
    expect(validateInput(scarce, 25, FULL_4X6).errors).toEqual([])
    expect(validateInput(scarce, 26, FULL_4X6).errors[0]).toMatch(/25 cartons différents/)
  })
})

describe('combinationsAtMost', () => {
  it('computes small binomials exactly and caps large ones', () => {
    expect(combinationsAtMost(25, 24, 1000)).toBe(25)
    expect(combinationsAtMost(26, 24, 1000)).toBe(325)
    expect(combinationsAtMost(10, 11, 1000)).toBe(0)
    expect(combinationsAtMost(120, 16, 100)).toBe(100)
  })
})
