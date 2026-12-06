import { describe, expect, it } from 'vitest'
import { fitText, wrap } from './fit-text'

/** Monospace measure: each character is half the font size wide. */
const measure = (text: string, size: number) => text.length * size * 0.5

describe('wrap', () => {
  it('wraps on words', () => {
    expect(wrap('La Rioule des compagnons du monde', 10, 60, measure)).toEqual(['La Rioule', 'des', 'compagnons', 'du monde'])
  })

  it('cuts a word wider than the box', () => {
    expect(wrap('Supercalifragilistic', 10, 50, measure)).toEqual(['Supercalif', 'ragilistic'])
  })
})

describe('fitText', () => {
  const box = { width: 80, height: 40, maxFontSize: 16, minFontSize: 6 }

  it('keeps the largest size for a short label', () => {
    expect(fitText('Muse', measure, box)).toEqual({ fontSize: 16, lines: ['Muse'] })
  })

  it('shrinks a long label until it fits the box', () => {
    const { fontSize, lines } = fitText('La Rioule des compagnons du monde', measure, box)
    expect(fontSize).toBeLessThan(16)
    expect(lines.length * fontSize * 1.15).toBeLessThanOrEqual(box.height)
    for (const line of lines) expect(measure(line, fontSize)).toBeLessThanOrEqual(box.width)
  })

  it('falls back to the minimum size when nothing fits', () => {
    expect(fitText('a '.repeat(200), measure, box).fontSize).toBe(6)
  })
})
