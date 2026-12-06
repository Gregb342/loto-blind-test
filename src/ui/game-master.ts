import { generateCards } from '../generator/generate'
import type { Card } from '../generator/types'
import type { SavedGeneration } from './storage'

/**
 * Regenerates the cards of a saved generation. Generation is deterministic, so
 * the same tracks, settings and seed give back exactly the printed cards.
 */
export function regenerate(generation: SavedGeneration): Card[] {
  const { tracks, cardCount, seed, format, emptyCells } = generation
  return generateCards({ tracks, cardCount, seed, format, emptyCells })
}

/** The card with this number, or undefined if there is none. */
export function findCard(cards: readonly Card[], number: number): Card | undefined {
  return Number.isInteger(number) ? cards.find((c) => c.number === number) : undefined
}
