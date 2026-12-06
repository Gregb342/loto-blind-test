import { describe, expect, it } from 'vitest'
import { buildAuthorizeUrl, handleCallback, makeChallenge, makeVerifier, redirectUriFor, startSignIn, storedToken, TOKEN_URL } from './auth'

function memoryStore() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('PKCE helpers', () => {
  it('computes base64url(SHA-256(verifier)) without padding', async () => {
    // Expected value computed independently with Python's hashlib + urlsafe_b64encode.
    expect(await makeChallenge('dBjftJeZ4CVP-mA3J8o9AS2tZmjYa5gJoCDeV8NRxlM')).toBe('kxhHYoRu3es5K548zqijgWGqEmm4lSQurA3VrM9QEBU')
  })

  it('builds verifiers from the unreserved character set', () => {
    const verifier = makeVerifier(new Uint8Array(64).map((_, i) => i * 7))
    expect(verifier).toHaveLength(64)
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]+$/)
  })

  it('uses the page as redirect URI', () => {
    expect(redirectUriFor({ origin: 'https://gregb342.github.io', pathname: '/loto-blind-test/' })).toBe('https://gregb342.github.io/loto-blind-test/')
    expect(redirectUriFor({ origin: 'http://127.0.0.1:5173', pathname: '/index.html' })).toBe('http://127.0.0.1:5173/')
  })

  it('asks only for the playlist read scopes', () => {
    const url = new URL(buildAuthorizeUrl('cid', 'https://x.test/', 'chal', 'st'))
    expect(url.searchParams.get('scope')).toBe('playlist-read-private playlist-read-collaborative')
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('response_type')).toBe('code')
  })
})

describe('sign-in round trip', () => {
  it('exchanges the code with the stored verifier and keeps the token', async () => {
    const store = memoryStore()
    const authorizeUrl = new URL(await startSignIn(store, 'cid', 'https://x.test/'))
    const state = authorizeUrl.searchParams.get('state')!

    let sentBody: URLSearchParams | undefined
    const fetchFn = async (url: string, init?: RequestInit) => {
      expect(url).toBe(TOKEN_URL)
      sentBody = init?.body as URLSearchParams
      return Response.json({ access_token: 'abc', token_type: 'Bearer', expires_in: 3600 })
    }
    const result = await handleCallback(`?code=xyz&state=${state}`, store, 'cid', fetchFn)

    expect(result).toEqual({ kind: 'signed-in', token: 'abc' })
    expect(sentBody?.get('code')).toBe('xyz')
    expect(sentBody?.get('client_id')).toBe('cid')
    expect(await makeChallenge(sentBody!.get('code_verifier')!)).toBe(authorizeUrl.searchParams.get('code_challenge'))
    expect(storedToken(store)).toBe('abc')
    expect(storedToken(store, Date.now() + 3600_000)).toBeUndefined()
  })

  it('rejects a callback whose state does not match', async () => {
    const store = memoryStore()
    await startSignIn(store, 'cid', 'https://x.test/')
    const result = await handleCallback('?code=xyz&state=forged', store, 'cid', async () => Response.json({}))
    expect(result.kind).toBe('error')
  })

  it('reports a cancelled sign-in and ignores ordinary URLs', async () => {
    const store = memoryStore()
    expect(await handleCallback('?error=access_denied&state=s', store, 'cid', fetch)).toEqual({ kind: 'error', message: 'Connexion à Spotify annulée.' })
    expect(await handleCallback('', store, 'cid', fetch)).toEqual({ kind: 'none' })
  })
})
