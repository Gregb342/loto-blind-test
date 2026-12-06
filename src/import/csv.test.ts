import { describe, expect, it } from 'vitest'
import { csvToTracks, decodeText, detectDelimiter, guessColumns, parseCsv, parseCsvRecords } from './csv'

describe('parseCsvRecords', () => {
  it('handles quotes, doubled quotes, delimiters and line breaks inside quotes', () => {
    const text = 'a,b\r\n"Queen, David Bowie","Say ""hi""\nagain"\n'
    expect(parseCsvRecords(text, ',')).toEqual([
      ['a', 'b'],
      ['Queen, David Bowie', 'Say "hi"\nagain'],
    ])
  })

  it('skips blank lines and keeps empty fields', () => {
    expect(parseCsvRecords('a,,c\n\n\nd,e,', ',')).toEqual([
      ['a', '', 'c'],
      ['d', 'e', ''],
    ])
  })
})

describe('detectDelimiter', () => {
  it('detects comma, semicolon and tab', () => {
    expect(detectDelimiter('Artist,Title\nMuse,Starlight')).toBe(',')
    expect(detectDelimiter('Artiste;Titre\nMuse;Starlight, live')).toBe(';')
    expect(detectDelimiter('Artist\tTitle\nMuse\tStarlight')).toBe('\t')
  })
})

describe('decodeText', () => {
  it('decodes UTF-8 with BOM, UTF-16 LE and falls back to Windows-1252', () => {
    expect(parseCsv(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Titre\nÉté')]))).headers).toEqual(['Titre'])
    const utf16 = new Uint8Array([0xff, 0xfe, ...[...'Été'].flatMap((c) => [c.charCodeAt(0), 0])])
    expect(decodeText(utf16)).toBe('Été')
    expect(decodeText(new Uint8Array([0xc9, 0x74, 0xe9]))).toBe('Été')
  })
})

describe('guessColumns', () => {
  it('recognizes an Exportify (Spotify) export', () => {
    const headers = ['Track URI', 'Track Name', 'Album Name', 'Artist Name(s)', 'Release Date']
    expect(guessColumns(headers)).toEqual({ artist: 3, title: 1 })
  })

  it('recognizes French headers', () => {
    expect(guessColumns(['Titre', 'Artiste', 'Album'])).toEqual({ artist: 1, title: 0 })
  })

  it('recognizes a TuneMyMusic export', () => {
    expect(guessColumns(['Track name', 'Artist name', 'Album', 'Playlist name', 'Type', 'ISRC'])).toEqual({
      artist: 1,
      title: 0,
    })
  })

  it('returns -1 when nothing matches', () => {
    expect(guessColumns(['foo', 'bar'])).toEqual({ artist: -1, title: -1 })
  })
})

describe('csvToTracks', () => {
  it('builds tracks from the chosen columns and skips empty rows', () => {
    const table = parseCsv('Track Name,Artist Name(s)\nStarlight,Muse\n,\n"Under Pressure","Queen, David Bowie"\n')
    expect(csvToTracks(table, 1, 0)).toEqual([
      { artist: 'Muse', title: 'Starlight' },
      { artist: 'Queen, David Bowie', title: 'Under Pressure' },
    ])
  })
})
