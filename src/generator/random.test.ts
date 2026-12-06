import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { createRandom, shuffle } from './random'

describe('createRandom', () => {
  it('produces the same sequence for the same seed', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const a = createRandom(seed)
        const b = createRandom(seed)
        for (let i = 0; i < 20; i++) expect(a()).toBe(b())
      }),
    )
  })

  it('stays within [0, 1)', () => {
    const random = createRandom(42)
    for (let i = 0; i < 10_000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('shuffle', () => {
  it('keeps the same elements and does not mutate the input', () => {
    fc.assert(
      fc.property(fc.array(fc.integer()), fc.integer(), (items, seed) => {
        const copy = [...items]
        const result = shuffle(items, createRandom(seed))
        expect(items).toEqual(copy)
        expect([...result].sort((x, y) => x - y)).toEqual([...items].sort((x, y) => x - y))
      }),
    )
  })

  it('is reproducible with the same seed', () => {
    const items = Array.from({ length: 50 }, (_, i) => i)
    expect(shuffle(items, createRandom(7))).toEqual(shuffle(items, createRandom(7)))
  })
})
