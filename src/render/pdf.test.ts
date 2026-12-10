/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { generateCards } from '../generator/generate'
import { CARD_STYLES } from './card-style'
import { buildCardsPdf } from './pdf'

const fonts = {
  regular: readFileSync(new URL('./fonts/Inter_600SemiBold.ttf', import.meta.url)),
  bold: readFileSync(new URL('./fonts/Inter_700Bold.ttf', import.meta.url)),
}

describe('buildCardsPdf', () => {
  it('puts 2 cards per A4 page', async () => {
    const tracks = Array.from({ length: 40 }, (_, i) => ({ title: `Morceau à l’accent ${i}`, artist: `Artiste ${i}` }))
    const cards = generateCards({ tracks, cardCount: 5, seed: 1, format: '4x6', emptyCells: false })
    const bytes = await buildCardsPdf(cards, fonts, { title: 'Loto Blind Test' })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(3)
    const { width, height } = doc.getPage(0).getSize()
    expect(Math.round(width)).toBe(595)
    expect(Math.round(height)).toBe(842)
  })

  it('draws 3×9 cards with empty cells', async () => {
    const tracks = Array.from({ length: 40 }, (_, i) => ({ title: `Morceau ${i}`, artist: `Artiste ${i}` }))
    const cards = generateCards({ tracks, cardCount: 3, seed: 1, format: '3x9', emptyCells: true })
    const doc = await PDFDocument.load(await buildCardsPdf(cards, fonts, { title: 'Loto Blind Test' }))
    expect(doc.getPageCount()).toBe(2)
  })

  it('draws the cards in every look of the site', async () => {
    const tracks = Array.from({ length: 40 }, (_, i) => ({ title: `Morceau ${i}`, artist: `Artiste ${i}` }))
    const cards = generateCards({ tracks, cardCount: 2, seed: 1, format: '4x6', emptyCells: true })
    for (const style of Object.values(CARD_STYLES)) {
      const doc = await PDFDocument.load(await buildCardsPdf(cards, fonts, { title: 'Loto Blind Test', style }))
      expect(doc.getPageCount()).toBe(1)
    }
  })
})
