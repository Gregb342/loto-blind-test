import type { Track } from '../generator/types'

export interface CsvTable {
  /** Column names, from the first row. */
  headers: string[]
  /** Data rows, without the header row. */
  rows: string[][]
  delimiter: string
}

const DELIMITERS = [',', ';', '\t', '|']

/**
 * Decodes file bytes: UTF-8 (with or without BOM), UTF-16 with BOM, and
 * Windows-1252 as a fallback when the bytes are not valid UTF-8 (old Excel exports).
 */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2))
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2))
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Splits CSV text into records (RFC 4180: quoted fields, doubled quotes, line breaks inside quotes). */
export function parseCsvRecords(text: string, delimiter: string): string[][] {
  const records: string[][] = []
  let record: string[] = []
  let field = ''
  let quoted = false
  let i = 0
  const endRecord = () => {
    record.push(field)
    field = ''
    if (!(record.length === 1 && record[0].trim() === '')) records.push(record)
    record = []
  }
  while (i < text.length) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += char
    } else if (char === '"' && field.trim() === '') {
      quoted = true
      field = ''
    } else if (char === delimiter) {
      record.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      endRecord()
    } else field += char
    i++
  }
  if (field !== '' || record.length > 0) endRecord()
  return records
}

/** Picks the delimiter that splits the first lines into the most consistent number of columns. */
export function detectDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).filter((l) => l.trim() !== '').slice(0, 10).join('\n')
  let best = ','
  let bestScore = 0
  for (const delimiter of DELIMITERS) {
    const counts = parseCsvRecords(sample, delimiter).map((r) => r.length)
    if (counts.length === 0) continue
    const first = counts[0]
    if (first < 2) continue
    const consistent = counts.filter((c) => c === first).length / counts.length
    const score = consistent * first
    if (score > bestScore) {
      bestScore = score
      best = delimiter
    }
  }
  return best
}

export function parseCsv(text: string): CsvTable {
  const clean = text.replace(/^﻿/, '')
  const delimiter = detectDelimiter(clean)
  const [headerRow = [], ...rows] = parseCsvRecords(clean, delimiter)
  const headers = headerRow.map((h, i) => h.trim() || `Colonne ${i + 1}`)
  return { headers, rows, delimiter }
}

const ARTIST_HINTS = ['artist name', 'artiste', 'artist', 'interprete', 'creator', 'auteur', 'band', 'groupe']
const TITLE_HINTS = ['track name', 'song name', 'titre', 'title', 'track', 'song', 'morceau', 'chanson', 'name', 'nom']

function simplify(header: string): string {
  return header
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Index of the header that best matches the hints (earlier hints win), or -1. */
function findColumn(headers: readonly string[], hints: readonly string[], exclude = -1): number {
  const simplified = headers.map(simplify)
  for (const hint of hints) {
    const exact = simplified.findIndex((h, i) => i !== exclude && h === hint)
    if (exact !== -1) return exact
  }
  for (const hint of hints) {
    const partial = simplified.findIndex((h, i) => i !== exclude && h.includes(hint))
    if (partial !== -1) return partial
  }
  return -1
}

/** Guesses the artist and title columns from common export headers (Exportify, TuneMyMusic, Excel…). */
export function guessColumns(headers: readonly string[]): { artist: number; title: number } {
  const artist = findColumn(headers, ARTIST_HINTS)
  const title = findColumn(headers, TITLE_HINTS, artist)
  return { artist, title }
}

/** Builds the tracks from the chosen columns, skipping rows where both cells are empty. */
export function csvToTracks(table: CsvTable, artistColumn: number, titleColumn: number): Track[] {
  const tracks: Track[] = []
  for (const row of table.rows) {
    const artist = (row[artistColumn] ?? '').trim()
    const title = (row[titleColumn] ?? '').trim()
    if (artist === '' && title === '') continue
    tracks.push({ artist, title })
  }
  return tracks
}
