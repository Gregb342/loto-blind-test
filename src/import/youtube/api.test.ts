import { describe, expect, it } from 'vitest'
import { extractPlaylistId, fetchPlaylist, splitVideo, unreadableReason, YouTubeError } from './api'
import notFound from './fixtures/error-not-found.json'
import page1 from './fixtures/playlist-page1.json'
import page2 from './fixtures/playlist-page2.json'

describe('extractPlaylistId', () => {
  it.each([
    ['https://music.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'],
    ['https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG&si=abc', 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabcdefghij12345', 'PLabcdefghij12345'],
    ['music.youtube.com/playlist?list=OLAK5uy_kXyz123456', 'OLAK5uy_kXyz123456'],
    ['  PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG  ', 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'],
  ])('reads %s', (input, expected) => {
    expect(extractPlaylistId(input)).toBe(expected)
  })

  it.each(['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?list=x', 'hello', ''])(
    'rejects %s',
    (input) => {
      expect(extractPlaylistId(input)).toBeUndefined()
    },
  )

  it('explains mixes and liked music', () => {
    expect(unreadableReason('RDCLAK5uy_abc')).toMatch(/mix/)
    expect(unreadableReason('LM')).toMatch(/privée/)
    expect(unreadableReason('PLabc')).toBeUndefined()
  })
})

describe('splitVideo', () => {
  it('uses the "Topic" channel as artist', () => {
    expect(splitVideo({ title: 'Heroes (2017 Remaster)', channel: 'David Bowie - Topic' })).toEqual({ artist: 'David Bowie', title: 'Heroes', split: true })
  })

  it('cuts "Artist - Title" and cleans the title', () => {
    expect(splitVideo({ title: 'Muse - Uprising [Official Video]', channel: 'Muse' })).toEqual({ artist: 'Muse', title: 'Uprising', split: true })
  })

  it('falls back to the channel name and flags the line', () => {
    expect(splitVideo({ title: 'Hello (Official Video)', channel: 'AdeleVEVO' })).toEqual({ artist: 'Adele', title: 'Hello', split: false })
  })
})

describe('fetchPlaylist', () => {
  it('follows page tokens, skips private and deleted videos', async () => {
    const urls: URL[] = []
    const fetchFn = async (input: string) => {
      const url = new URL(input)
      urls.push(url)
      return Response.json(url.searchParams.get('pageToken') ? page2 : page1)
    }
    const result = await fetchPlaylist(fetchFn, 'KEY', 'PLtest')
    expect(urls).toHaveLength(2)
    expect(urls[0].searchParams.get('playlistId')).toBe('PLtest')
    expect(urls[0].searchParams.get('key')).toBe('KEY')
    expect(urls[0].searchParams.get('maxResults')).toBe('50')
    expect(urls[1].searchParams.get('pageToken')).toBe('EAAaBlBUOkNESQ')
    expect(result.skipped).toBe(2)
    expect(result.lines).toEqual([
      { artist: 'Muse', title: 'Starlight', split: true },
      { artist: 'Stromae', title: 'Papaoutai', split: true },
      { artist: 'Queen', title: 'Bohemian Rhapsody', split: true },
      { artist: 'Adele', title: 'Rolling in the Deep', split: false },
      { artist: 'Daft Punk', title: 'Get Lucky ft. Pharrell Williams, Nile Rodgers', split: true },
    ])
  })

  it('explains a missing playlist', async () => {
    const fetchFn = async () => Response.json(notFound, { status: 404 })
    await expect(fetchPlaylist(fetchFn, 'KEY', 'PLnope')).rejects.toThrow(YouTubeError)
    await expect(fetchPlaylist(fetchFn, 'KEY', 'PLnope')).rejects.toThrow(/introuvable/)
  })
})
