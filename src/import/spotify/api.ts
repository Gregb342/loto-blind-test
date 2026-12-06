import type { Track } from '../../generator/types'
import { cleanTitle } from '../clean-title'
import type { FetchLike } from './auth'

/**
 * Spotify Web API calls, as of the February 2026 changes: playlist contents come
 * from GET /playlists/{id}/items (fields "items" / "item", formerly "tracks" /
 * "track") and only for playlists the user owns or collaborates on.
 */

export const API_BASE = 'https://api.spotify.com/v1'

export interface PlaylistSummary {
  id: string
  name: string
  /** Number of items (tracks and episodes), as Spotify reports it. */
  total: number
  owner: string
  collaborative: boolean
}

export class SpotifyError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/** GETs a Spotify URL (absolute, or a path under the API base). */
async function get(fetchFn: FetchLike, token: string, url: string): Promise<unknown> {
  const response = await fetchFn(url.startsWith('https://') ? url : API_BASE + url, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) throw new SpotifyError(errorMessage(response.status), response.status)
  return response.json()
}

function errorMessage(status: number): string {
  switch (status) {
    case 401:
      return 'La connexion à Spotify a expiré : reconnectez-vous.'
    case 403:
      return 'Spotify refuse l’accès. Le compte doit être ajouté par Grégoire dans le tableau de bord Spotify (5 comptes maximum), et la playlist doit vous appartenir ou être collaborative.'
    case 429:
      return 'Spotify limite les appels : réessayez dans une minute.'
    default:
      return `Spotify ne répond pas correctement (erreur ${status}).`
  }
}

/** Playlists the signed-in user owns or collaborates on, the only ones Spotify lets us read. */
export async function listReadablePlaylists(fetchFn: FetchLike, token: string): Promise<PlaylistSummary[]> {
  const me = (await get(fetchFn, token, '/me')) as { id?: unknown }
  const myId = typeof me.id === 'string' ? me.id : ''
  const result: PlaylistSummary[] = []
  let next: string | null = '/me/playlists?limit=50'
  while (next) {
    const page = (await get(fetchFn, token, next)) as { items?: unknown[]; next?: string | null }
    for (const raw of page.items ?? []) {
      const playlist = toSummary(raw)
      if (playlist && (playlist.owner === myId || playlist.collaborative)) result.push(playlist)
    }
    next = page.next ?? null
  }
  return result
}

function toSummary(raw: unknown): PlaylistSummary | undefined {
  if (!isObject(raw) || typeof raw.id !== 'string') return undefined
  // "items" since February 2026; "tracks" kept as a fallback for older responses.
  const counter = isObject(raw.items) ? raw.items : isObject(raw.tracks) ? raw.tracks : undefined
  const owner = isObject(raw.owner) && typeof raw.owner.id === 'string' ? raw.owner.id : ''
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : '',
    total: typeof counter?.total === 'number' ? counter.total : 0,
    owner,
    collaborative: raw.collaborative === true,
  }
}

export interface PlaylistTracks {
  tracks: Track[]
  /** Podcast episodes and empty entries, left out. */
  skipped: number
}

/** All the songs of a playlist, 50 per call, titles cleaned of release mentions. */
export async function fetchPlaylistTracks(fetchFn: FetchLike, token: string, playlistId: string): Promise<PlaylistTracks> {
  const fields = 'next,items(item(type,name,artists(name)),track(type,name,artists(name)))'
  let next: string | null = `/playlists/${encodeURIComponent(playlistId)}/items?limit=50&fields=${encodeURIComponent(fields)}`
  const pages: unknown[] = []
  while (next) {
    const page = (await get(fetchFn, token, next)) as { next?: string | null }
    pages.push(page)
    next = page.next ?? null
  }
  return playlistPagesToTracks(pages)
}

/** Pure conversion of raw /items pages to tracks: the first artist is the one on the card. */
export function playlistPagesToTracks(pages: readonly unknown[]): PlaylistTracks {
  const tracks: Track[] = []
  let skipped = 0
  for (const page of pages) {
    const items = isObject(page) && Array.isArray(page.items) ? page.items : []
    for (const entry of items) {
      const item = isObject(entry) ? (isObject(entry.item) ? entry.item : isObject(entry.track) ? entry.track : undefined) : undefined
      const name = item && typeof item.name === 'string' ? item.name.trim() : ''
      if (!item || item.type === 'episode' || name === '') {
        skipped++
        continue
      }
      const firstArtist = Array.isArray(item.artists) ? item.artists.find(isObject) : undefined
      const artist = firstArtist && typeof firstArtist.name === 'string' ? firstArtist.name.trim() : ''
      tracks.push({ title: cleanTitle(name), artist })
    }
  }
  return { tracks, skipped }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
