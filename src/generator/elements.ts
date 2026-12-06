import type { CardElement, ElementKind, Track } from './types'

/** Normalizes a label for comparison: case, accents and extra spaces are ignored. */
export function normalizeLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Turns the tracks into card elements: one title and one artist per track,
 * deduplicated by kind and normalized label. Order follows the input, so the
 * result is deterministic.
 */
export function buildElements(tracks: readonly Track[]): CardElement[] {
  const elements: CardElement[] = []
  const seen = new Set<string>()
  const add = (kind: ElementKind, label: string) => {
    const normalized = normalizeLabel(label)
    if (normalized === '') return
    const id = `${kind}:${normalized}`
    if (seen.has(id)) return
    seen.add(id)
    elements.push({ id, kind, label: label.trim().replace(/\s+/g, ' ') })
  }
  for (const track of tracks) {
    add('title', track.title)
    add('artist', track.artist)
  }
  return elements
}
