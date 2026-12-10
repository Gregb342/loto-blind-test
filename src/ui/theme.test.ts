import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, THEMES, isThemeId, loadTheme, saveTheme } from './theme'

function memoryStore() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('theme', () => {
  it('defaults to Kermesse, the look chosen by Léa', () => {
    expect(DEFAULT_THEME).toBe('kermesse')
    expect(loadTheme(memoryStore())).toBe('kermesse')
    expect(loadTheme(undefined)).toBe('kermesse')
  })

  it('remembers every look', () => {
    const store = memoryStore()
    for (const { id } of THEMES) {
      saveTheme(store, id)
      expect(loadTheme(store)).toBe(id)
    }
  })

  it('ignores an unknown saved value', () => {
    const store = memoryStore()
    store.setItem('loto-blind-test:theme:v1', 'neon')
    expect(loadTheme(store)).toBe(DEFAULT_THEME)
    expect(isThemeId('neon')).toBe(false)
  })

  it('survives a storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {},
    }
    expect(loadTheme(broken)).toBe(DEFAULT_THEME)
    expect(() => saveTheme(broken, 'verger')).not.toThrow()
  })
})
