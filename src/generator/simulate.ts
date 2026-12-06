import { normalizeLabel } from './elements'
import { createRandom, shuffle } from './random'
import type { Card, Track } from './types'

export const MILESTONES = ['quine', 'doubleQuine', 'fullCard'] as const
export type Milestone = (typeof MILESTONES)[number]

/** Rows a card must complete to reach each milestone (full card: all of them). */
function rowsNeeded(milestone: Milestone, rowCount: number): number {
  return milestone === 'quine' ? 1 : milestone === 'doubleQuine' ? Math.min(2, rowCount) : rowCount
}

export interface MilestoneStats {
  /** Median number of tracks played before the first winner, or undefined if most games never get there. */
  medianTracks: number | undefined
  /** Share of the simulated games where some card reached the milestone before the playlist ended. */
  reachedRatio: number
}

export type SimulationResult = Record<Milestone, MilestoneStats>

/**
 * Plays the playlist in random order many times (seeded) and records, for
 * each milestone, how many tracks are played before the first card gets
 * there. A track marks its title and every cell of its artist; empty cells
 * count as done.
 */
export function simulateGames(cards: readonly Card[], tracks: readonly Track[], seed: number, runs = 200): SimulationResult {
  // Index of every filled cell: element id -> rows (as a flat card×row index) that hold it.
  const rowsByElement = new Map<string, number[]>()
  const rowSizes: number[] = []
  const rowCount = cards[0]?.rows.length ?? 0
  cards.forEach((card, c) =>
    card.rows.forEach((row, r) => {
      const flatRow = c * rowCount + r
      rowSizes[flatRow] = row.filter((e) => e !== null).length
      for (const element of row) {
        if (!element) continue
        const list = rowsByElement.get(element.id) ?? []
        list.push(flatRow)
        rowsByElement.set(element.id, list)
      }
    }),
  )
  const trackElements = tracks.map((t) => [`title:${normalizeLabel(t.title)}`, `artist:${normalizeLabel(t.artist)}`])

  const random = createRandom(seed ^ 0x5eed5eed)
  const results: Record<Milestone, number[]> = { quine: [], doubleQuine: [], fullCard: [] }

  for (let run = 0; run < runs; run++) {
    const remaining = [...rowSizes]
    const doneRows = new Array<number>(cards.length).fill(0)
    for (let c = 0; c < cards.length; c++)
      for (let r = 0; r < rowCount; r++) if (remaining[c * rowCount + r] === 0) doneRows[c]++
    const marked = new Set<string>()
    const firstAt: Partial<Record<Milestone, number>> = {}
    const best = () => Math.max(0, ...doneRows)
    const record = (played: number) => {
      for (const m of MILESTONES) if (firstAt[m] === undefined && best() >= rowsNeeded(m, rowCount)) firstAt[m] = played
    }

    const order = shuffle(trackElements, random)
    order.forEach((elements, index) => {
      for (const id of elements) {
        if (marked.has(id)) continue
        marked.add(id)
        for (const flatRow of rowsByElement.get(id) ?? []) {
          if (--remaining[flatRow] === 0) doneRows[Math.floor(flatRow / rowCount)]++
        }
      }
      record(index + 1)
    })
    for (const m of MILESTONES) results[m].push(firstAt[m] ?? Infinity)
  }

  const stats = (values: number[]): MilestoneStats => {
    const sorted = [...values].sort((a, b) => a - b)
    const median = sorted.length === 0 ? Infinity : sorted[Math.floor((sorted.length - 1) / 2)]
    return {
      medianTracks: Number.isFinite(median) ? median : undefined,
      reachedRatio: values.length === 0 ? 0 : values.filter(Number.isFinite).length / values.length,
    }
  }
  return { quine: stats(results.quine), doubleQuine: stats(results.doubleQuine), fullCard: stats(results.fullCard) }
}

/** "≈ 25 min" or "≈ 1 h 05" for a number of seconds, rounded to the minute. */
export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60))
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}
