/** A song of the playlist, as produced by every importer. */
export interface Track {
  title: string
  artist: string
}

export type ElementKind = 'title' | 'artist'

/** One thing a player can mark on a card: a song title or an artist name. */
export interface CardElement {
  /** Stable key: kind + normalized label. */
  id: string
  kind: ElementKind
  /** Label as first typed by the user. */
  label: string
}

export interface Card {
  /** 1-based card number, printed on the card ("Carton n° 12"). */
  number: number
  /** Grid cells, row by row; null is an empty cell. */
  rows: (CardElement | null)[][]
}
