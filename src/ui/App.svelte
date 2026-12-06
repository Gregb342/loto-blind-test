<script lang="ts">
  import type { ParsedLine } from '../import/pasted-text'
  import GameMasterView from './GameMasterView.svelte'
  import GenerateStep from './GenerateStep.svelte'
  import PasteStep from './PasteStep.svelte'
  import ReviewStep from './ReviewStep.svelte'
  import { browserStore, clearSession, loadSession, saveSession, type GenerationSettings } from './storage'
  import { makeRow, type TrackRow } from './tracks'

  type Step = 'paste' | 'review' | 'generate'

  const store = browserStore()
  const saved = store ? loadSession(store) : undefined
  const resumed = (saved?.tracks.length ?? 0) > 0

  // Back from the Spotify sign-in page: show the import step, where the sign-in completes.
  const spotifyCallback = /[?&](code|error)=/.test(location.search)
  let step = $state<Step>(resumed && !spotifyCallback ? 'review' : 'paste')
  let rows = $state<TrackRow[]>(resumed ? saved!.tracks.map((t) => makeRow(t)) : [])
  let settings = $state<GenerationSettings | undefined>(saved?.settings)
  let showResumed = $state(resumed)
  let view = $state<'make' | 'game-master'>('make')
  const TITLE = 'Loto Blind Test'

  // Saves the list and the settings on every change, in this browser only.
  $effect(() => {
    const tracks = rows.map(({ title, artist, split }) => ({ title, artist, split }))
    if (store) saveSession(store, { tracks, settings: $state.snapshot(settings) })
  })

  function onparsed(lines: ParsedLine[]) {
    rows = lines.length > 0 ? lines.map((line) => makeRow(line)) : [makeRow()]
    showResumed = false
    step = 'review'
  }

  function startOver() {
    rows = []
    showResumed = false
    if (store) clearSession(store)
    step = 'paste'
  }
</script>

<main>
  <header>
    <h1>Loto Blind Test</h1>
    <p class="hint">Des cartons de loto dont les cases sont les titres et les artistes de votre playlist.</p>
    <nav>
      <button class:secondary={view !== 'make'} onclick={() => (view = 'make')}>Créer des cartons</button>
      <button class:secondary={view !== 'game-master'} onclick={() => (view = 'game-master')}>
        Afficher un carton (MJ)
      </button>
    </nav>
  </header>

  {#if view === 'game-master'}
    <GameMasterView title={TITLE} />
  {:else}
  {#if showResumed}
    <div class="resumed">
      <span>Liste et réglages repris de votre dernière visite ({rows.length} morceau{rows.length > 1 ? 'x' : ''}).</span>
      <button class="secondary" onclick={startOver}>Repartir de zéro</button>
    </div>
  {/if}

  {#if step === 'paste'}
    <PasteStep {onparsed} />
  {:else if step === 'review'}
    <ReviewStep bind:rows onback={() => (step = 'paste')} onnext={() => (step = 'generate')} />
  {:else}
    <GenerateStep tracks={$state.snapshot(rows)} bind:settings onback={() => (step = 'review')} />
  {/if}
  {/if}
</main>

<style>
  main {
    max-width: 60rem;
    margin: 2rem auto 4rem;
    padding: 0 1rem;
  }
  header {
    margin-bottom: 1.5rem;
  }
  nav {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
  }
  .resumed {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 1.5rem;
    padding: 0.6rem 1rem;
    background: #eef3ff;
    border-radius: 8px;
  }
</style>
