<script lang="ts">
  import { onMount } from 'svelte'
  import type { Track } from '../generator/types'
  import { fetchPlaylistTracks, listReadablePlaylists, SpotifyError, type PlaylistSummary } from '../import/spotify/api'
  import { handleCallback, redirectUriFor, signOut, startSignIn, storedToken } from '../import/spotify/auth'
  import { SPOTIFY_CLIENT_ID } from '../import/spotify/config'

  let { onimported }: { onimported: (tracks: Track[]) => void } = $props()

  const store = typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  const fetchFn = (input: string, init?: RequestInit) => fetch(input, init)

  let token = $state<string | undefined>(store ? storedToken(store) : undefined)
  let playlists = $state<PlaylistSummary[] | undefined>()
  let selectedId = $state('')
  let busy = $state(false)
  let error = $state('')

  const selected = $derived(playlists?.find((p) => p.id === selectedId))

  // On load: finish a sign-in coming back from Spotify, then list the playlists.
  onMount(() => {
    void init()
  })

  async function init() {
    if (!store || !SPOTIFY_CLIENT_ID) return
    const result = await handleCallback(location.search, store, SPOTIFY_CLIENT_ID, fetchFn)
    if (result.kind !== 'none') history.replaceState(null, '', redirectUriFor(location))
    if (result.kind === 'error') error = result.message
    if (result.kind === 'signed-in') token = result.token
    if (token) await loadPlaylists()
  }

  async function connect() {
    if (!store) return
    location.assign(await startSignIn(store, SPOTIFY_CLIENT_ID, redirectUriFor(location)))
  }

  function disconnect() {
    if (store) signOut(store)
    token = undefined
    playlists = undefined
  }

  async function run(action: () => Promise<void>) {
    busy = true
    error = ''
    try {
      await action()
    } catch (e) {
      error = e instanceof SpotifyError ? e.message : 'Impossible de joindre Spotify. Vérifiez votre connexion.'
      if (e instanceof SpotifyError && e.status === 401) disconnect()
    } finally {
      busy = false
    }
  }

  function loadPlaylists() {
    return run(async () => {
      playlists = await listReadablePlaylists(fetchFn, token!)
      selectedId = playlists[0]?.id ?? ''
    })
  }

  function importSelected() {
    return run(async () => {
      const result = await fetchPlaylistTracks(fetchFn, token!, selectedId)
      if (result.tracks.length === 0) {
        error = 'Cette playlist ne contient aucun morceau.'
        return
      }
      onimported(result.tracks)
    })
  }
</script>

<section>
  <h2>… ou importez une playlist Spotify</h2>
  {#if !SPOTIFY_CLIENT_ID}
    <p class="hint">La connexion à Spotify n’est pas encore configurée sur ce site.</p>
  {:else if !token}
    <p class="hint">
      Réservé aux comptes autorisés par l’organisateur (5 maximum). Seules vos playlists et les playlists collaboratives
      sont accessibles. Rien n’est envoyé ailleurs qu’à Spotify.
    </p>
    <div class="actions start">
      <button disabled={busy} onclick={connect}>Se connecter à Spotify</button>
    </div>
  {:else if playlists}
    {#if playlists.length === 0}
      <p class="hint">
        Aucune playlist à vous ni collaborative. Pour la playlist de quelqu’un d’autre, copiez ses morceaux dans une
        nouvelle playlist à vous.
      </p>
    {:else}
      <label>
        Playlist
        <select bind:value={selectedId} disabled={busy}>
          {#each playlists as playlist (playlist.id)}
            <option value={playlist.id}>
              {playlist.name} ({playlist.total} élément{playlist.total > 1 ? 's' : ''}){playlist.collaborative ? ' · collaborative' : ''}
            </option>
          {/each}
        </select>
      </label>
      <p class="hint">Vous ne trouvez pas une playlist suivie ? Spotify ne laisse lire que vos playlists et les collaboratives.</p>
    {/if}
    <div class="actions start">
      <button class="secondary" disabled={busy} onclick={disconnect}>Se déconnecter</button>
      <button disabled={busy || !selected} onclick={importSelected}>
        {busy ? 'Import…' : 'Relire cette playlist'}
      </button>
    </div>
  {:else}
    <p class="hint">{busy ? 'Chargement de vos playlists…' : ''}</p>
    {#if !busy}
      <div class="actions start">
        <button class="secondary" onclick={disconnect}>Se déconnecter</button>
        <button onclick={loadPlaylists}>Recharger mes playlists</button>
      </div>
    {/if}
  {/if}
  {#if error}<p class="error">{error}</p>{/if}
</section>

<style>
  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-weight: 600;
  }
  select {
    font: inherit;
    padding: 0.3rem 0.5rem;
    max-width: 100%;
  }
  .start {
    justify-content: flex-start;
  }
</style>
