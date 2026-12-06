import type { Track } from '../generator/types'

/** " - ", " – " or " — ": a dash surrounded by spaces separates artist and title. */
const SEPARATOR = /\s+[-–—]\s+/
/** Leading numbering such as "1. " or "12) ". */
const NUMBERING = /^\d+[.)]\s+/

export interface ParsedLine extends Track {
  /** False when the line had no separator: the whole line went into the title. */
  split: boolean
}

/**
 * Parses pasted text, one "Artist - Title" per line. The line is cut at the
 * first separator, so dashes inside the title are kept. Empty lines are skipped.
 */
export function parsePastedText(text: string): ParsedLine[] {
  const result: ParsedLine[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(NUMBERING, '')
    if (line === '') continue
    const match = SEPARATOR.exec(line)
    if (!match) {
      result.push({ artist: '', title: line, split: false })
      continue
    }
    result.push({
      artist: line.slice(0, match.index).trim(),
      title: line.slice(match.index + match[0].length).trim(),
      split: true,
    })
  }
  return result
}
