import { buildElements } from './elements'
import { createRandom, shuffle, type Random } from './random'
import type { Card, CardElement, Track } from './types'

export const GRID = { rows: 4, columns: 6 } as const
export const CELLS_PER_CARD = GRID.rows * GRID.columns

export const LIMITS = {
  maxTracks: 65,
  maxCards: 100,
  /** Below this many tracks we only warn. */
  recommendedMinTracks: 50,
  /** Attempts to redraw a card that duplicates an earlier one. */
  duplicateRetries: 50,
} as const

export interface GenerationInput {
  tracks: readonly Track[]
  cardCount: number
  seed: number
}

export interface Validation {
  errors: string[]
  warnings: string[]
}

export class GenerationError extends Error {}

/** Checks the blocking limits and the soft recommendations, without generating. */
export function validateInput(tracks: readonly Track[], cardCount: number): Validation {
  const errors: string[] = []
  const warnings: string[] = []
  const elementCount = buildElements(tracks).length

  if (tracks.length > LIMITS.maxTracks) {
    errors.push(`La playlist compte ${tracks.length} morceaux : ${LIMITS.maxTracks} au maximum.`)
  }
  if (!Number.isInteger(cardCount) || cardCount < 1 || cardCount > LIMITS.maxCards) {
    errors.push(`Le nombre de cartons doit être compris entre 1 et ${LIMITS.maxCards}.`)
  }
  if (elementCount < CELLS_PER_CARD) {
    errors.push(
      `Il faut au moins ${CELLS_PER_CARD} titres et artistes distincts pour remplir un carton (${elementCount} actuellement).`,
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
 * Series rule: each card takes the 24 elements used the least so far, ties
 * broken at random. The spread between the most and least used element thus
 * never exceeds 1, and an element appears at most once per card.
 */
export function generateCards(input: GenerationInput): Card[] {
  const { errors } = validateInput(input.tracks, input.cardCount)
  if (errors.length > 0) throw new GenerationError(errors.join(' '))

  const elements = buildElements(input.tracks)
  const random = createRandom(input.seed)
  const uses = new Map<string, number>(elements.map((e) => [e.id, 0]))
  const seenSets = new Set<string>()
  const cards: Card[] = []

  for (let number = 1; number <= input.cardCount; number++) {
    const picked = pickUniqueSet(elements, uses, seenSets, random)
    if (!picked) {
      throw new GenerationError(
        `Impossible de créer ${input.cardCount} cartons tous différents avec ${elements.length} titres et artistes. Réduisez le nombre de cartons ou ajoutez des morceaux.`,
      )
    }
    for (const element of picked.elements) uses.set(element.id, uses.get(element.id)! + 1)
    seenSets.add(picked.key)
    cards.push({ number, rows: placeInGrid(picked.elements, random) })
  }
  return cards
}

function pickUniqueSet(
  elements: readonly CardElement[],
  uses: ReadonlyMap<string, number>,
  seenSets: ReadonlySet<string>,
  random: Random,
): { elements: CardElement[]; key: string } | undefined {
  for (let attempt = 0; attempt < LIMITS.duplicateRetries; attempt++) {
    // Shuffle first, then a stable sort by use count: random tie-break.
    const chosen = shuffle(elements, random)
      .sort((a, b) => uses.get(a.id)! - uses.get(b.id)!)
      .slice(0, CELLS_PER_CARD)
    const key = setKey(chosen)
    if (!seenSets.has(key)) return { elements: chosen, key }
  }
  return undefined
}

/** Identifies a card by its set of elements, whatever their position. */
export function setKey(elements: readonly CardElement[]): string {
  return elements
    .map((e) => e.id)
    .sort()
    .join('\n')
}

function placeInGrid(elements: readonly CardElement[], random: Random): CardElement[][] {
  const placed = shuffle(elements, random)
  const rows: CardElement[][] = []
  for (let r = 0; r < GRID.rows; r++) {
    rows.push(placed.slice(r * GRID.columns, (r + 1) * GRID.columns))
  }
  return rows
}
