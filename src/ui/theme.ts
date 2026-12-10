import type { KeyValueStore } from './storage'

/** Looks of the app screen (the PDF is not affected). The first one is the default. */
export const THEMES = [
  { id: 'kermesse', label: 'Kermesse' },
  { id: 'verger', label: 'Verger' },
  { id: 'soiree', label: 'Soirée' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

export const DEFAULT_THEME: ThemeId = THEMES[0].id

const KEY = 'loto-blind-test:theme:v1'

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value)
}

/** The saved look, or the default one when nothing valid is saved. */
export function loadTheme(store: KeyValueStore | undefined): ThemeId {
  try {
    const saved = store?.getItem(KEY)
    return isThemeId(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function saveTheme(store: KeyValueStore | undefined, theme: ThemeId): void {
  try {
    store?.setItem(KEY, theme)
  } catch {
    // Storage full or blocked: the look simply won't be remembered.
  }
}

/** Sets the look on the page: app.css reads the data-theme attribute of <html>. */
export function applyTheme(theme: ThemeId, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = theme
}
