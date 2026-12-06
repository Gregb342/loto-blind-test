import { describe, expect, it } from 'vitest'
import {
  clearSession,
  loadGeneration,
  loadSession,
  saveGeneration,
  saveSession,
  type KeyValueStore,
  type SavedGeneration,
} from './storage'

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v
    },
    removeItem: (k) => {
      delete data[k]
    },
  }
}

const settings = { format: '3x9' as const, emptyCells: true, cardCount: 40, seed: 123456 }

describe('session storage', () => {
  it('saves and restores the list and the settings', () => {
    const store = memoryStore()
    const session = { tracks: [{ title: 'Starlight', artist: 'Muse', split: true }], settings }
    saveSession(store, session)
    expect(loadSession(store)).toEqual(session)
  })

  it('restores the list even without settings', () => {
    const store = memoryStore()
    saveSession(store, { tracks: [{ title: 'A', artist: 'B', split: false }] })
    expect(loadSession(store)).toEqual({ tracks: [{ title: 'A', artist: 'B', split: false }], settings: undefined })
  })

  it('returns nothing when empty, and clears', () => {
    const store = memoryStore()
    expect(loadSession(store)).toBeUndefined()
    saveSession(store, { tracks: [], settings })
    clearSession(store)
    expect(loadSession(store)).toBeUndefined()
  })

  it('ignores malformed data instead of failing', () => {
    expect(loadSession(memoryStore({ 'loto-blind-test:session:v1': '{not json' }))).toBeUndefined()
    const odd = memoryStore({
      'loto-blind-test:session:v1': JSON.stringify({
        tracks: [{ title: 'A', artist: 'B' }, { title: 3 }, null],
        settings: { format: '5x5', emptyCells: true, cardCount: 1, seed: 1 },
      }),
    })
    expect(loadSession(odd)).toEqual({ tracks: [{ title: 'A', artist: 'B', split: true }], settings: undefined })
  })

  it('keeps working when the storage refuses writes', () => {
    const store = memoryStore()
    store.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    expect(() => saveSession(store, { tracks: [] })).not.toThrow()
  })
})

describe('generation storage', () => {
  it('saves and restores the last generation', () => {
    const store = memoryStore()
    const generation: SavedGeneration = {
      ...settings,
      tracks: [{ title: 'Starlight', artist: 'Muse' }],
      generatedAt: '2026-12-06T16:00:00.000Z',
    }
    saveGeneration(store, generation)
    expect(loadGeneration(store)).toEqual(generation)
  })

  it('rejects a generation without valid settings', () => {
    const store = memoryStore({
      'loto-blind-test:generation:v1': JSON.stringify({ tracks: [], generatedAt: 'x', format: '4x6', seed: 'abc' }),
    })
    expect(loadGeneration(store)).toBeUndefined()
  })
})
