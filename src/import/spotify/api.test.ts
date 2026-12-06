import { describe, expect, it } from 'vitest'
import { fetchPlaylistTracks, listReadablePlaylists, playlistPagesToTracks, SpotifyError } from './api'
import me from './fixtures/me.json'
import playlists1 from './fixtures/me-playlists-page1.json'
import playlists2 from './fixtures/me-playlists-page2.json'
import items1 from './fixtures/playlist-items-page1.json'
import items2 from './fixtures/playlist-items-page2.json'

/** A fake fetch serving recorded responses by URL prefix, and logging the calls. */
function fakeFetch(routes: Record<string, unknown>) {
  const calls: { url: string; auth: string | null }[] = []
  const fetchFn = async (url: string, init?: RequestInit) => {
    calls.push({ url, auth: new Headers(init?.headers).get('Authorization') })
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix))
    if (key === undefined) return new Response('not found', { status: 404 })
    const body = routes[key]
    return typeof body === 'number' ? new Response('', { status: body }) : Response.json(body)
  }
  return { fetchFn, calls }
}

const API = 'https://api.spotify.com/v1'

describe('listReadablePlaylists', () => {
  it('follows pages and keeps only owned or collaborative playlists', async () => {
    const { fetchFn, calls } = fakeFetch({
      [`${API}/me/playlists?offset=50`]: playlists2,
      [`${API}/me/playlists`]: playlists1,
      [`${API}/me`]: me,
    })
    const result = await listReadablePlaylists(fetchFn, 'tok')
    expect(result).toEqual([
      { id: '37i9dQZF1DXcBWIGoYBM5M', name: 'Soirée loto', total: 58, owner: 'gregoire', collaborative: false },
      { id: 'collabPlaylist01', name: 'Années 80 entre amis', total: 12, owner: 'lea', collaborative: true },
    ])
    expect(calls.every((c) => c.auth === 'Bearer tok')).toBe(true)
    expect(calls).toHaveLength(3)
  })

  it('turns a 403 into an explanation about the allow-list', async () => {
    const { fetchFn } = fakeFetch({ [`${API}/me`]: 403 })
    await expect(listReadablePlaylists(fetchFn, 'tok')).rejects.toThrow(SpotifyError)
    await expect(listReadablePlaylists(fetchFn, 'tok')).rejects.toThrow(/5 comptes maximum/)
  })
})

describe('fetchPlaylistTracks', () => {
  it('reads every page of /items and converts the songs', async () => {
    const { fetchFn, calls } = fakeFetch({
      [`${API}/playlists/37i9dQZF1DXcBWIGoYBM5M/items?offset=50`]: items2,
      [`${API}/playlists/37i9dQZF1DXcBWIGoYBM5M/items`]: items1,
    })
    const result = await fetchPlaylistTracks(fetchFn, 'tok', '37i9dQZF1DXcBWIGoYBM5M')
    expect(calls[0].url).toContain('/playlists/37i9dQZF1DXcBWIGoYBM5M/items?limit=50&fields=')
    expect(result.tracks).toEqual([
      { artist: 'Muse', title: 'Starlight' },
      { artist: 'Queen', title: 'Bohemian Rhapsody' },
      { artist: 'Daft Punk', title: 'Get Lucky (feat. Pharrell Williams and Nile Rodgers)' },
      { artist: '', title: 'Ma démo' },
      { artist: 'Stromae', title: 'Alors on danse' },
    ])
    expect(result.skipped).toBe(2)
  })
})

describe('playlistPagesToTracks', () => {
  it('ignores malformed pages and entries', () => {
    expect(playlistPagesToTracks([null, {}, { items: [42, { item: { name: 3 } }] }])).toEqual({ tracks: [], skipped: 2 })
  })
})
