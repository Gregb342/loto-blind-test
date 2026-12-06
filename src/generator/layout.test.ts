import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { FORMATS, MIN_ELEMENTS, drawMask, filledCellCount, gridLayout, type GridFormat } from './layout'
import { createRandom } from './random'

const formats = Object.keys(FORMATS) as GridFormat[]

describe('gridLayout', () => {
  it('follows the spec: 4 filled per row in 4×6, 5 in 3×9, every cell without empty cells', () => {
    expect(filledCellCount(gridLayout('4x6', true))).toBe(16)
    expect(filledCellCount(gridLayout('3x9', true))).toBe(15)
    expect(filledCellCount(gridLayout('4x6', false))).toBe(24)
    expect(filledCellCount(gridLayout('3x9', false))).toBe(27)
    expect(MIN_ELEMENTS).toBe(15)
  })
})

describe('drawMask', () => {
  it.each(formats)('in %s with empty cells: same filled count per row, every column covered', (format) => {
    const layout = gridLayout(format, true)
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const mask = drawMask(layout, createRandom(seed))
        expect(mask).toHaveLength(layout.rows)
        for (const row of mask) {
          expect(row).toHaveLength(layout.columns)
          expect(row.filter(Boolean)).toHaveLength(layout.filledPerRow)
        }
        for (let c = 0; c < layout.columns; c++) expect(mask.some((row) => row[c])).toBe(true)
      }),
      { numRuns: 300 },
    )
  })

  it('is deterministic and varies with the seed', () => {
    const layout = gridLayout('3x9', true)
    expect(drawMask(layout, createRandom(4))).toEqual(drawMask(layout, createRandom(4)))
    const masks = new Set(Array.from({ length: 20 }, (_, s) => JSON.stringify(drawMask(layout, createRandom(s)))))
    expect(masks.size).toBeGreaterThan(15)
  })

  it('fills everything and draws nothing without empty cells', () => {
    let calls = 0
    const counting = () => {
      calls++
      return 0.5
    }
    const mask = drawMask(gridLayout('4x6', false), counting)
    expect(mask.flat().every(Boolean)).toBe(true)
    expect(calls).toBe(0)
  })
})
