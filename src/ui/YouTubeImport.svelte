<script lang="ts">
  import { extractPlaylistId, fetchPlaylist, unreadableReason, YouTubeError } from '../import/youtube/api'
  import { YOUTUBE_API_KEY } from '../import/youtube/config'
  import type { ParsedLine } from '../import/pasted-text'

  let { onimported }: { onimported: (lines: ParsedLine[]) => void } = $props()

  let link = $state('')
  let busy = $state(false)
  let error = $state('')

  const playlistId = $derived(extractPlaylistId(link))

  async function importPlaylist() {
    error = ''
    if (!playlistId) {
      error = 'Collez le lien d’une playlist (il contient « list= »).'
      return
    }
    const reason = unreadableReason(playlistId)
    if (reason) {
      error = reason
      return
    }
    busy = true
    try {
      const result = await fetchPlaylist((input, init) => fetch(input, init), YOUTUBE_API_KEY, playlistId)
      if (result.lines.length === 0) error = 'Cette playlist ne contient aucune vidéo lisible.'
      else onimported(result.lines)
    } catch (e) {
      error = e instanceof YouTubeError ? e.message : 'Impossible de joindre YouTube. Vérifiez votre connexion.'
    } finally {
      busy = false
    }
  }
</script>

<section>
  <h2>… ou collez un lien de playlist YouTube Music</h2>
  {#if !YOUTUBE_API_KEY}
    <p class="hint">L’import YouTube n’est pas encore configuré sur ce site.</p>
  {:else}
    <p class="hint">
      Playlist publique ou non répertoriée, sur YouTube Music ou YouTube. Les titres des vidéos sont découpés en artiste et
      titre : vérifiez-les à la relecture.
    </p>
    <form
      class="row"
      onsubmit={(event) => {
        event.preventDefault()
        void importPlaylist()
      }}
    >
      <input type="url" bind:value={link} placeholder="https://music.youtube.com/playlist?list=…" disabled={busy} />
      <button type="submit" disabled={busy || link.trim() === ''}>{busy ? 'Import…' : 'Relire cette playlist'}</button>
    </form>
  {/if}
  {#if error}<p class="error">{error}</p>{/if}
</section>

<style>
  .row {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  input {
    flex: 1 1 20rem;
    font: inherit;
    padding: 0.4rem 0.6rem;
  }
</style>
