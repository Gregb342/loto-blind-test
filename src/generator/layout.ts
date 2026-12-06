import { shuffle, type Random } from './random'

export type GridFormat = '4x6' | '3x9'

/** Shape of a card: its size and how many cells of each row hold an element. */
export interface GridLayout {
  format: GridFormat
  rows: number
  columns: number
  /** Same for every row, so that every row is equally hard to complete. */
  filledPerRow: number
}

/** Grid formats of the beta; with empty cells, filledPerRow comes from the spec. */
export const FORMATS: Record<GridFormat, { rows: number; columns: number; filledPerRowWithEmptyCells: number; label: string }> = {
  '4x6': { rows: 4, columns: 6, filledPerRowWithEmptyCells: 4, label: '4 lignes × 6 colonnes' },
  '3x9': { rows: 3, columns: 9, filledPerRowWithEmptyCells: 5, label: '3 lignes × 9 colonnes (loto classique)' },
}

export function gridLayout(format: GridFormat, emptyCells: boolean): GridLayout {
  const { rows, columns, filledPerRowWithEmptyCells } = FORMATS[format]
  return { format, rows, columns, filledPerRow: emptyCells ? filledPerRowWithEmptyCells : columns }
}

export function filledCellCount(layout: GridLayout): number {
  return layout.rows * layout.filledPerRow
}

/** Fewest distinct elements any layout of the beta needs: below this, no card can be made. */
export const MIN_ELEMENTS = Math.min(
  ...Object.values(FORMATS).map((f) => f.rows * Math.min(f.columns, f.filledPerRowWithEmptyCells)),
)

/** Redraws allowed before giving up on a mask; never reached in practice for the beta formats. */
const MASK_ATTEMPTS = 1000

/**
 * Draws which cells of a card are filled: each row gets filledPerRow columns at
 * random, and the draw is repeated until every column has at least one filled
 * cell. A full layout draws nothing, so it consumes no randomness.
 */
export function drawMask(layout: GridLayout, random: Random): boolean[][] {
  const { rows, columns, filledPerRow } = layout
  if (filledPerRow === columns) return Array.from({ length: rows }, () => Array<boolean>(columns).fill(true))
  if (rows * filledPerRow < columns) throw new Error('Layout cannot fill every column')

  const indices = Array.from({ length: columns }, (_, i) => i)
  for (let attempt = 0; attempt < MASK_ATTEMPTS; attempt++) {
    const mask = Array.from({ length: rows }, () => {
      const filled = new Set(shuffle(indices, random).slice(0, filledPerRow))
      return indices.map((c) => filled.has(c))
    })
    if (indices.every((c) => mask.some((row) => row[c]))) return mask
  }
  throw new Error('Could not draw a mask covering every column')
}
