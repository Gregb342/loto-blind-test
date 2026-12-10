import { normalizeLabel } from '../generator/elements'
import type { Track } from '../generator/types'

/** A row of the review table. */
export interface TrackRow extends Track {
  /** Stable key for Svelte's keyed each. */
  key: number
  /** False when the pasted line had no "Artist - Title" separator. */
  split: boolean
}

let nextKey = 1
export function makeRow(track: Partial<TrackRow> = {}): TrackRow {
  return { key: nextKey++, title: track.title ?? '', artist: track.artist ?? '', split: track.split ?? true }
}

/** Keys of the rows that repeat an earlier row (same title and artist). */
export function duplicateKeys(rows: readonly TrackRow[]): Set<number> {
  const seen = new Set<string>()
  const duplicates = new Set<number>()
  for (const row of rows) {
    const id = `${normalizeLabel(row.artist)}\n${normalizeLabel(row.title)}`
    if (seen.has(id)) duplicates.add(row.key)
    else seen.add(id)
  }
  return duplicates
}

/** A fresh 32-bit seed. Only the UI draws true randomness; the generator never does. */
export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}

/**
 * Keeps the first `max` rows, in playlist order, and returns the rest apart
 * so that the review step can list what was left out.
 */
export function truncateRows<T>(rows: readonly T[], max: number): { kept: T[]; dropped: T[] } {
  return { kept: rows.slice(0, max), dropped: rows.slice(max) }
}
