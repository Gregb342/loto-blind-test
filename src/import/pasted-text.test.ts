import { describe, expect, it } from 'vitest'
import { parsePastedText } from './pasted-text'

describe('parsePastedText', () => {
  it('splits "Artist - Title" lines', () => {
    expect(parsePastedText('Muse - Starlight\nQueen - Bohemian Rhapsody')).toEqual([
      { artist: 'Muse', title: 'Starlight', split: true },
      { artist: 'Queen', title: 'Bohemian Rhapsody', split: true },
    ])
  })

  it('cuts at the first separator only', () => {
    expect(parsePastedText('Daft Punk - One More Time - Radio Edit')[0]).toMatchObject({
      artist: 'Daft Punk',
      title: 'One More Time - Radio Edit',
    })
  })

  it('accepts en and em dashes and keeps hyphens inside words', () => {
    expect(parsePastedText('AC-DC – Thunderstruck\nJay-Z — Empire State of Mind')).toMatchObject([
      { artist: 'AC-DC', title: 'Thunderstruck' },
      { artist: 'Jay-Z', title: 'Empire State of Mind' },
    ])
  })

  it('skips blank lines, trims, handles CRLF and leading numbering', () => {
    expect(parsePastedText('\r\n  1. Muse - Starlight  \r\n\r\n12) Queen - Bohemian Rhapsody\r\n')).toMatchObject([
      { artist: 'Muse', title: 'Starlight' },
      { artist: 'Queen', title: 'Bohemian Rhapsody' },
    ])
  })

  it('flags lines without a separator', () => {
    expect(parsePastedText('Starlight')).toEqual([{ artist: '', title: 'Starlight', split: false }])
  })
})
