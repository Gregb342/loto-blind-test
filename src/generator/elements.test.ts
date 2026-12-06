import { describe, expect, it } from 'vitest'
import { buildElements, normalizeLabel } from './elements'

describe('normalizeLabel', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normalizeLabel('  Édith   PIAF ')).toBe('edith piaf')
  })
})

describe('buildElements', () => {
  it('gives one title and one artist per track', () => {
    const elements = buildElements([{ title: 'Starlight', artist: 'Muse' }])
    expect(elements).toEqual([
      { id: 'title:starlight', kind: 'title', label: 'Starlight' },
      { id: 'artist:muse', kind: 'artist', label: 'Muse' },
    ])
  })

  it('counts an artist with several tracks only once', () => {
    const elements = buildElements([
      { title: 'Starlight', artist: 'Muse' },
      { title: 'Uprising', artist: 'muse' },
    ])
    expect(elements.filter((e) => e.kind === 'artist')).toHaveLength(1)
    expect(elements).toHaveLength(3)
  })

  it('deduplicates identical titles from different artists', () => {
    const elements = buildElements([
      { title: 'Hello', artist: 'Adele' },
      { title: 'hello', artist: 'Lionel Richie' },
    ])
    expect(elements.filter((e) => e.kind === 'title')).toHaveLength(1)
  })

  it('keeps a title and an artist with the same label apart', () => {
    const elements = buildElements([
      { title: 'Kiss', artist: 'Prince' },
      { title: 'I Was Made for Lovin’ You', artist: 'KISS' },
    ])
    expect(elements.map((e) => e.id)).toContain('title:kiss')
    expect(elements.map((e) => e.id)).toContain('artist:kiss')
  })

  it('skips empty labels', () => {
    expect(buildElements([{ title: 'Intro', artist: '  ' }])).toHaveLength(1)
  })
})
