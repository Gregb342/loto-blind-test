import { cleanTitle } from '../clean-title'
import { parsePastedText, type ParsedLine } from '../pasted-text'

/**
 * YouTube Music playlists through the YouTube Data API v3 (playlistItems.list,
 * 1 quota unit per page of 50). Works for public and unlisted playlists, with an
 * API key and no sign-in. Nothing but the playlist ID and the key is sent.
 */

export const API_URL = 'https://youtube.googleapis.com/youtube/v3/playlistItems'

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export class YouTubeError extends Error {}

/** Playlist ID from a YouTube / YouTube Music link, or a bare ID. */
export function extractPlaylistId(input: string): string | undefined {
  const text = input.trim()
  if (/^[\w-]{10,}$/.test(text) && !text.includes('.')) return text
  try {
    const url = new URL(text.includes('://') ? text : `https://${text}`)
    if (!/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname)) return undefined
    const list = url.searchParams.get('list')
    return list && /^[\w-]+$/.test(list) ? list : undefined
  } catch {
    return undefined
  }
}

/** Auto-generated mixes ("RD…") and "Liked music" ("LM") cannot be read with an API key. */
export function unreadableReason(playlistId: string): string | undefined {
  if (playlistId.startsWith('RD')) return 'Ce lien est un mix généré automatiquement par YouTube : enregistrez-le d’abord comme playlist.'
  if (playlistId === 'LM' || playlistId === 'LL' || playlistId === 'WL') {
    return 'Cette playlist est privée par nature : copiez ses morceaux dans une playlist publique ou non répertoriée.'
  }
  return undefined
}

export interface YouTubeItem {
  title: string
  /** Channel that uploaded the video; absent for private or deleted videos. */
  channel?: string
}

export interface PlaylistLines {
  lines: ParsedLine[]
  /** Private or deleted videos, left out. */
  skipped: number
}

/** All the videos of a playlist, 50 per call, split into artist and title. */
export async function fetchPlaylist(fetchFn: FetchLike, apiKey: string, playlistId: string): Promise<PlaylistLines> {
  const pages: unknown[] = []
  let pageToken: string | undefined
  do {
    const params = new URLSearchParams({
      part: 'snippet',
      maxResults: '50',
      playlistId,
      key: apiKey,
      fields: 'nextPageToken,items(snippet(title,videoOwnerChannelTitle))',
    })
    if (pageToken) params.set('pageToken', pageToken)
    const response = await fetchFn(`${API_URL}?${params}`)
    if (!response.ok) throw new YouTubeError(await errorMessage(response))
    const page = (await response.json()) as { nextPageToken?: unknown }
    pages.push(page)
    pageToken = typeof page.nextPageToken === 'string' ? page.nextPageToken : undefined
  } while (pageToken && pages.length < 100)
  return pagesToLines(pages)
}

async function errorMessage(response: Response): Promise<string> {
  let reason = ''
  try {
    const body = (await response.json()) as { error?: { errors?: { reason?: string }[] } }
    reason = body.error?.errors?.[0]?.reason ?? ''
  } catch {
    // No JSON body: rely on the status.
  }
  if (reason === 'playlistNotFound' || response.status === 404) {
    return 'Playlist introuvable. Vérifiez le lien : la playlist doit être publique ou non répertoriée.'
  }
  if (reason === 'playlistItemsNotAccessible') return 'Cette playlist est privée : passez-la en « non répertoriée » ou « publique ».'
  if (reason === 'quotaExceeded' || reason === 'rateLimitExceeded') {
    return 'Le quota quotidien de l’API YouTube est atteint : réessayez demain, ou exportez la playlist en CSV.'
  }
  if (response.status === 400 || response.status === 403) return 'YouTube refuse la clé d’API de ce site (clé invalide ou restreinte à une autre adresse).'
  return `YouTube ne répond pas correctement (erreur ${response.status}).`
}

/** Pure conversion of raw playlistItems pages. */
export function pagesToLines(pages: readonly unknown[]): PlaylistLines {
  const lines: ParsedLine[] = []
  let skipped = 0
  for (const page of pages) {
    const items = isObject(page) && Array.isArray(page.items) ? page.items : []
    for (const entry of items) {
      const snippet = isObject(entry) && isObject(entry.snippet) ? entry.snippet : undefined
      const title = snippet && typeof snippet.title === 'string' ? snippet.title : ''
      const channel = snippet && typeof snippet.videoOwnerChannelTitle === 'string' ? snippet.videoOwnerChannelTitle : undefined
      if (title.trim() === '' || channel === undefined) {
        skipped++
        continue
      }
      lines.push(splitVideo({ title, channel }))
    }
  }
  return { lines, skipped }
}

/**
 * Splits a video into artist and title:
 * - YouTube Music "Artist - Topic" channels: the channel is the artist, the video title is the title;
 * - otherwise "Artist - Title (Official Video)" is cut at the first dash;
 * - otherwise the channel name (without "VEVO" / "Official") is a guess, flagged for review.
 */
export function splitVideo(item: YouTubeItem): ParsedLine {
  const title = item.title.trim()
  const channel = (item.channel ?? '').trim()
  const topic = /^(.*?)\s+-\s+Topic$/i.exec(channel)
  if (topic) return { artist: topic[1].trim(), title: cleanTitle(title), split: true }

  const parsed = parsePastedText(title)[0]
  if (parsed?.split) return { artist: parsed.artist, title: cleanTitle(parsed.title), split: true }

  const guess = channel.replace(/\s*(VEVO|Official|Officiel)$/i, '').trim()
  return { artist: guess, title: cleanTitle(title), split: false }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
