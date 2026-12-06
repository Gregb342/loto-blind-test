/**
 * Spotify sign-in with OAuth "Authorization Code + PKCE": no client secret,
 * everything happens in the browser. The access token stays in sessionStorage
 * (this tab only) and is only ever sent to api.spotify.com.
 * https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
 */

export const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize'
export const TOKEN_URL = 'https://accounts.spotify.com/api/token'
/** Read the user's private and collaborative playlists; nothing else. */
export const SCOPES = 'playlist-read-private playlist-read-collaborative'

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

const KEYS = {
  pending: 'loto-blind-test:spotify:pending',
  token: 'loto-blind-test:spotify:token',
} as const

const VERIFIER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'

/** A PKCE code verifier: 64 characters from the unreserved set (RFC 7636 allows 43 to 128). */
export function makeVerifier(randomBytes: Uint8Array): string {
  return Array.from(randomBytes, (b) => VERIFIER_CHARS[b % VERIFIER_CHARS.length]).join('')
}

/** The S256 code challenge: base64url(SHA-256(verifier)), without padding. */
export async function makeChallenge(verifier: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
  return btoa(String.fromCharCode(...digest))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

/** The redirect URI is the page itself, without query, hash or "index.html". */
export function redirectUriFor(location: Pick<Location, 'origin' | 'pathname'>): string {
  return location.origin + location.pathname.replace(/index\.html$/, '')
}

export function buildAuthorizeUrl(clientId: string, redirectUri: string, challenge: string, state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES,
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  })
  return `${AUTHORIZE_URL}?${params}`
}

/** Prepares the sign-in and returns the Spotify URL to send the browser to. */
export async function startSignIn(store: KeyValueStore, clientId: string, redirectUri: string): Promise<string> {
  const verifier = makeVerifier(crypto.getRandomValues(new Uint8Array(64)))
  const state = makeVerifier(crypto.getRandomValues(new Uint8Array(16)))
  store.setItem(KEYS.pending, JSON.stringify({ verifier, state, redirectUri }))
  return buildAuthorizeUrl(clientId, redirectUri, await makeChallenge(verifier), state)
}

export type CallbackResult =
  | { kind: 'none' }
  | { kind: 'signed-in'; token: string }
  | { kind: 'error'; message: string }

/**
 * Handles the return from Spotify (?code=…&state=… or ?error=…). Returns 'none'
 * when the URL is not a Spotify callback. The caller then removes the query
 * from the address bar.
 */
export async function handleCallback(
  search: string,
  store: KeyValueStore,
  clientId: string,
  fetchFn: FetchLike,
): Promise<CallbackResult> {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  const error = params.get('error')
  const state = params.get('state')
  if (!code && !error) return { kind: 'none' }

  const pendingRaw = store.getItem(KEYS.pending)
  store.removeItem(KEYS.pending)
  if (error) {
    return { kind: 'error', message: error === 'access_denied' ? 'Connexion à Spotify annulée.' : `Spotify a refusé la connexion (${error}).` }
  }
  const pending = parsePending(pendingRaw)
  if (!pending || pending.state !== state) {
    return { kind: 'error', message: 'Réponse de Spotify inattendue : relancez la connexion.' }
  }

  const response = await fetchFn(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: code!,
      redirect_uri: pending.redirectUri,
      client_id: clientId,
      code_verifier: pending.verifier,
    }),
  })
  if (!response.ok) return { kind: 'error', message: `Spotify n'a pas validé la connexion (erreur ${response.status}).` }
  const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown }
  if (typeof body.access_token !== 'string') return { kind: 'error', message: 'Spotify n’a pas renvoyé de jeton.' }
  const expiresIn = typeof body.expires_in === 'number' ? body.expires_in : 3600
  store.setItem(KEYS.token, JSON.stringify({ token: body.access_token, expiresAt: Date.now() + expiresIn * 1000 }))
  return { kind: 'signed-in', token: body.access_token }
}

/** The stored access token, if still valid for at least a minute. */
export function storedToken(store: KeyValueStore, now = Date.now()): string | undefined {
  try {
    const raw = JSON.parse(store.getItem(KEYS.token) ?? 'null') as { token?: unknown; expiresAt?: unknown } | null
    if (raw && typeof raw.token === 'string' && typeof raw.expiresAt === 'number' && raw.expiresAt - 60_000 > now) {
      return raw.token
    }
  } catch {
    // Malformed: treated as signed out.
  }
  return undefined
}

export function signOut(store: KeyValueStore): void {
  store.removeItem(KEYS.token)
}

function parsePending(raw: string | null): { verifier: string; state: string; redirectUri: string } | undefined {
  try {
    const value = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    if (value && typeof value.verifier === 'string' && typeof value.state === 'string' && typeof value.redirectUri === 'string') {
      return { verifier: value.verifier, state: value.state, redirectUri: value.redirectUri }
    }
  } catch {
    // Malformed: treated as no pending sign-in.
  }
  return undefined
}
