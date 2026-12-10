import { rgb, type RGB } from 'pdf-lib'

/** Colors of a printed card. The paper stays white in every look, to print well. */
export interface CardStyle {
  /** Rounded frame around the card. */
  frame: RGB
  /** "LOTO BLIND TEST" in the header. */
  title: RGB
  /** Fill of an empty cell. */
  empty: RGB
}

function hex(value: string): RGB {
  const n = Number.parseInt(value.slice(1), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/**
 * One style per look of the site (same ids as the menu). Same colors as the
 * --card-* variables of src/app.css, so the PDF matches the on-screen preview.
 */
export const CARD_STYLES = {
  kermesse: { frame: hex('#2a5bd7'), title: hex('#d9402b'), empty: hex('#ffe9a8') },
  verger: { frame: hex('#5d7f1f'), title: hex('#5d7f1f'), empty: hex('#e9ece0') },
  soiree: { frame: hex('#ff4fa3'), title: hex('#c2186b'), empty: hex('#f3e6ef') },
} as const satisfies Record<string, CardStyle>

export type CardStyleId = keyof typeof CARD_STYLES
