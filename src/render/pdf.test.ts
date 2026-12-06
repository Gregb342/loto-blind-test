/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { generateCards } from '../generator/generate'
import { buildCardsPdf } from './pdf'

const fonts = {
  regular: readFileSync(new URL('./fonts/Inter_600SemiBold.ttf', import.meta.url)),
  bold: readFileSync(new URL('./fonts/Inter_700Bold.ttf', import.meta.url)),
}

describe('buildCardsPdf', () => {
  it('puts 2 cards per A4 page', async () => {
    const tracks = Array.from({ length: 40 }, (_, i) => ({ title: `Morceau à l’accent ${i}`, artist: `Artiste ${i}` }))
    const cards = generateCards({ tracks, cardCount: 5, seed: 1 })
    const bytes = await buildCardsPdf(cards, fonts, { title: 'Loto Blind Test' })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(3)
    const { width, height } = doc.getPage(0).getSize()
    expect(Math.round(width)).toBe(595)
    expect(Math.round(height)).toBe(842)
  })
})
