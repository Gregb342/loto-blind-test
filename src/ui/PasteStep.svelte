<script lang="ts">
  import { parsePastedText, type ParsedLine } from '../import/pasted-text'
  import CsvImport from './CsvImport.svelte'
  import SpotifyImport from './SpotifyImport.svelte'
  import YouTubeImport from './YouTubeImport.svelte'

  let { onparsed }: { onparsed: (lines: ParsedLine[]) => void } = $props()
  let text = $state('')
  const lineCount = $derived(text.split(/\r?\n/).filter((l) => l.trim() !== '').length)
</script>

<section>
  <h2>1. Collez votre playlist…</h2>
  <p class="hint">Un morceau par ligne, sous la forme <code>Artiste - Titre</code>.</p>
  <textarea
    bind:value={text}
    rows="16"
    placeholder={'Muse - Starlight\nQueen - Bohemian Rhapsody\nDaft Punk - One More Time'}
  ></textarea>
  <div class="actions">
    <span class="hint">{lineCount} ligne{lineCount > 1 ? 's' : ''}</span>
    <button class="secondary" onclick={() => onparsed([])}>Saisir à la main</button>
    <button disabled={lineCount === 0} onclick={() => onparsed(parsePastedText(text))}>Relire la liste</button>
  </div>
</section>

<SpotifyImport onimported={(tracks) => onparsed(tracks.map((t) => ({ ...t, split: true })))} />

<YouTubeImport onimported={onparsed} />

<CsvImport onimported={(tracks) => onparsed(tracks.map((t) => ({ ...t, split: true })))} />

<style>
  textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 0.75rem;
    resize: vertical;
  }
</style>
