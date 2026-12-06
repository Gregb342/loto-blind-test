import { FORMATS, type GridFormat } from '../generator/layout'
import type { Track } from '../generator/types'

/**
 * Local save, in the browser only (localStorage): nothing leaves the device.
 * Reads are defensive: anything missing or malformed is ignored, never thrown.
 */

export interface GenerationSettings {
  format: GridFormat
  emptyCells: boolean
  cardCount: number
  seed: number
}

export interface SavedTrack extends Track {
  /** False when the pasted line had no "Artist - Title" separator. */
  split: boolean
}

/** Work in progress: the reviewed list and the settings. */
export interface SavedSession {
  tracks: SavedTrack[]
  settings?: GenerationSettings
}

/** Everything needed to regenerate exactly the last cards (generation is deterministic). */
export interface SavedGeneration extends GenerationSettings {
  tracks: Track[]
  /** ISO date of the generation. */
  generatedAt: string
}

/** The part of the Web Storage API we use; lets tests pass an in-memory fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const KEYS = {
  session: 'loto-blind-test:session:v1',
  generation: 'loto-blind-test:generation:v1',
} as const

export function saveSession(store: KeyValueStore, session: SavedSession): void {
  write(store, KEYS.session, session)
}

export function loadSession(store: KeyValueStore): SavedSession | undefined {
  const raw = read(store, KEYS.session)
  if (!isObject(raw) || !Array.isArray(raw.tracks)) return undefined
  const tracks = raw.tracks.filter(isTrack).map((t) => ({ title: t.title, artist: t.artist, split: t.split !== false }))
  return { tracks, settings: parseSettings(raw.settings) }
}

export function clearSession(store: KeyValueStore): void {
  store.removeItem(KEYS.session)
}

export function saveGeneration(store: KeyValueStore, generation: SavedGeneration): void {
  write(store, KEYS.generation, generation)
}

export function loadGeneration(store: KeyValueStore): SavedGeneration | undefined {
  const raw = read(store, KEYS.generation)
  if (!isObject(raw) || !Array.isArray(raw.tracks) || typeof raw.generatedAt !== 'string') return undefined
  const settings = parseSettings(raw)
  if (!settings) return undefined
  const tracks = raw.tracks.filter(isTrack).map((t) => ({ title: t.title, artist: t.artist }))
  return { ...settings, tracks, generatedAt: raw.generatedAt }
}

function parseSettings(raw: unknown): GenerationSettings | undefined {
  if (!isObject(raw)) return undefined
  const { format, emptyCells, cardCount, seed } = raw
  if (typeof format !== 'string' || !(format in FORMATS)) return undefined
  if (typeof emptyCells !== 'boolean') return undefined
  if (!Number.isInteger(cardCount) || !Number.isInteger(seed)) return undefined
  return { format: format as GridFormat, emptyCells, cardCount: cardCount as number, seed: seed as number }
}

function isTrack(value: unknown): value is SavedTrack {
  return isObject(value) && typeof value.title === 'string' && typeof value.artist === 'string'
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function read(store: KeyValueStore, key: string): unknown {
  try {
    const text = store.getItem(key)
    return text === null ? undefined : JSON.parse(text)
  } catch {
    return undefined
  }
}

function write(store: KeyValueStore, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // Full or disabled storage (private browsing): the app keeps working without saving.
  }
}

/** The browser's localStorage, or undefined where it is unavailable. */
export function browserStore(): KeyValueStore | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}
