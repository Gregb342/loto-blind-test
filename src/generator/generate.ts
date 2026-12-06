import { buildElements } from './elements'
import { drawMask, filledCellCount, gridLayout, type GridFormat, type GridLayout } from './layout'
import { createRandom, shuffle, type Random } from './random'
import type { Card, CardElement, Track } from './types'

export const LIMITS = {
  maxTracks: 65,
  maxCards: 100,
  /** Below this many tracks we only warn. */
  recommendedMinTracks: 50,
  /** Attempts to redraw a card that duplicates an earlier one. */
  duplicateRetries: 50,
} as const

export interface GridSettings {
  format: GridFormat
  emptyCells: boolean
}

export interface GenerationInput extends GridSettings {
  tracks: readonly Track[]
  cardCount: number
  seed: number
}

export interface Validation {
  errors: string[]
  warnings: string[]
}

export class GenerationError extends Error {}

/** Number of distinct k-element sets among n, capped at `cap` (exact below it). */
export function combinationsAtMost(n: number, k: number, cap: number): number {
  if (k < 0 || k > n) return 0
  let result = 1
  for (let i = 1; i <= k; i++) {
    result = (result * (n - k + i)) / i
    if (result >= cap) return cap
  }
  return Math.round(result)
}

/** Checks the blocking limits and the soft recommendations, without generating. */
export function validateInput(tracks: readonly Track[], cardCount: number, grid: GridSettings): Validation {
  const errors: string[] = []
  const warnings: string[] = []
  const elementCount = buildElements(tracks).length
  const cells = filledCellCount(gridLayout(grid.format, grid.emptyCells))
  const validCount = Number.isInteger(cardCount) && cardCount >= 1 && cardCount <= LIMITS.maxCards

  if (tracks.length > LIMITS.maxTracks) {
    errors.push(`La playlist compte ${tracks.length} morceaux : ${LIMITS.maxTracks} au maximum.`)
  }
  if (!validCount) {
    errors.push(`Le nombre de cartons doit être compris entre 1 et ${LIMITS.maxCards}.`)
  }
  if (elementCount < cells) {
    errors.push(
      `Il faut au moins ${cells} titres et artistes distincts pour remplir un carton de ce format (${elementCount} actuellement).`,
    )
  } else if (validCount && combinationsAtMost(elementCount, cells, cardCount) < cardCount) {
    const possible = combinationsAtMost(elementCount, cells, cardCount)
    errors.push(
      `Avec ${elementCount} titres et artistes, on ne peut faire que ${possible} carton${possible > 1 ? 's' : ''} différent${possible > 1 ? 's' : ''} dans ce format. Réduisez le nombre de cartons, ajoutez des morceaux ou activez les cases vides.`,
    )
  }
  if (tracks.length < LIMITS.recommendedMinTracks && errors.length === 0) {
    warnings.push(
      `Moins de ${LIMITS.recommendedMinTracks} morceaux : les parties seront courtes et les cartons se ressembleront davantage.`,
    )
  }
  return { errors, warnings }
}

/**
 * Generates the cards. Pure and deterministic: same input, same cards.
 *
 * Series rule: each card takes the elements used the least so far (as many as
 * it has filled cells), ties broken at random. The spread between the most and
 * least used element thus never exceeds 1, and an element appears at most once
 * per card. Then a mask of filled cells is drawn (same count per row, every
 * column covered) and the elements are shuffled into it.
 */
export function generateCards(input: GenerationInput): Card[] {
  const { errors } = validateInput(input.tracks, input.cardCount, input)
  if (errors.length > 0) throw new GenerationError(errors.join(' '))

  const layout = gridLayout(input.format, input.emptyCells)
  const cellCount = filledCellCount(layout)
  const elements = buildElements(input.tracks)
  const random = createRandom(input.seed)
  const uses = new Map<string, number>(elements.map((e) => [e.id, 0]))
  const seenSets = new Set<string>()
  const cards: Card[] = []

  for (let number = 1; number <= input.cardCount; number++) {
    const picked = pickUniqueSet(elements, cellCount, uses, seenSets, random)
    if (!picked) {
      throw new GenerationError(
        `Impossible de créer ${input.cardCount} cartons tous différents avec ${elements.length} titres et artistes. Réduisez le nombre de cartons ou ajoutez des morceaux.`,
      )
    }
    for (const element of picked.elements) uses.set(element.id, uses.get(element.id)! + 1)
    seenSets.add(picked.key)
    cards.push({ number, rows: placeInGrid(picked.elements, layout, random) })
  }
  return cards
}

function pickUniqueSet(
  elements: readonly CardElement[],
  count: number,
  uses: ReadonlyMap<string, number>,
  seenSets: ReadonlySet<string>,
  random: Random,
): { elements: CardElement[]; key: string } | undefined {
  for (let attempt = 0; attempt < LIMITS.duplicateRetries; attempt++) {
    // Shuffle first, then a stable sort by use count: random tie-break.
    const chosen = shuffle(elements, random)
      .sort((a, b) => uses.get(a.id)! - uses.get(b.id)!)
      .slice(0, count)
    const key = setKey(chosen)
    if (!seenSets.has(key)) return { elements: chosen, key }
  }
  return undefined
}

/** Identifies a card by its set of elements, whatever their position. */
export function setKey(elements: readonly (CardElement | null)[]): string {
  return elements
    .filter((e): e is CardElement => e !== null)
    .map((e) => e.id)
    .sort()
    .join('\n')
}

function placeInGrid(elements: readonly CardElement[], layout: GridLayout, random: Random): (CardElement | null)[][] {
  const placed = shuffle(elements, random)
  const mask = drawMask(layout, random)
  let next = 0
  return mask.map((row) => row.map((filled) => (filled ? placed[next++] : null)))
}
