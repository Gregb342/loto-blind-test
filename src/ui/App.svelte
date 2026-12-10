<script lang="ts">
  import type { ParsedLine } from '../import/pasted-text'
  import GameMasterView from './GameMasterView.svelte'
  import GenerateStep from './GenerateStep.svelte'
  import PasteStep from './PasteStep.svelte'
  import ReviewStep from './ReviewStep.svelte'
  import { browserStore, clearSession, loadSession, saveSession, type GenerationSettings } from './storage'
  import { THEMES, applyTheme, loadTheme, saveTheme, type ThemeId } from './theme'
  import { LIMITS } from '../generator/generate'
  import { makeRow, truncateRows, type TrackRow } from './tracks'

  type Step = 'paste' | 'review' | 'generate'

  const store = browserStore()
  const saved = store ? loadSession(store) : undefined
  const resumed = (saved?.tracks.length ?? 0) > 0

  // Back from the Spotify sign-in page: show the import step, where the sign-in completes.
  const spotifyCallback = /[?&](code|error)=/.test(location.search)
  let step = $state<Step>(resumed && !spotifyCallback ? 'review' : 'paste')
  // Beyond the maximum, only the first tracks of the playlist are kept; the review step lists the others.
  const initial = truncateRows(resumed ? saved!.tracks.map((t) => makeRow(t)) : [], LIMITS.maxTracks)
  let rows = $state<TrackRow[]>(initial.kept)
  let dropped = $state<TrackRow[]>(initial.dropped)
  let settings = $state<GenerationSettings | undefined>(saved?.settings)
  let showResumed = $state(resumed)
  let view = $state<'make' | 'game-master'>('make')
  const TITLE = 'Loto Blind Test'

  // Look of the screen, remembered in this browser.
  let theme = $state<ThemeId>(loadTheme(store))
  $effect(() => {
    applyTheme(theme)
    saveTheme(store, theme)
  })

  // Saves the list and the settings on every change, in this browser only.
  $effect(() => {
    const tracks = rows.map(({ title, artist, split }) => ({ title, artist, split }))
    if (store) saveSession(store, { tracks, settings: $state.snapshot(settings) })
  })

  function onparsed(lines: ParsedLine[]) {
    const { kept, dropped: left } = truncateRows(lines.map((line) => makeRow(line)), LIMITS.maxTracks)
    rows = kept.length > 0 ? kept : [makeRow()]
    dropped = left
    showResumed = false
    step = 'review'
  }

  function startOver() {
    rows = []
    dropped = []
    showResumed = false
    if (store) clearSession(store)
    step = 'paste'
  }
</script>

<main>
  <header class="hero">
    <label class="theme-picker">
      Look
      <select bind:value={theme}>
        {#each THEMES as option (option.id)}<option value={option.id}>{option.label}</option>{/each}
      </select>
    </label>
    <div class="brand">
      <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1.5" y="1.5" width="29" height="29" rx="6" fill="none" stroke="currentColor" stroke-width="3" />
        <rect x="7" y="7" width="7" height="7" rx="1.5" fill="currentColor" />
        <rect x="18" y="7" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.35" />
        <rect x="7" y="18" width="7" height="7" rx="1.5" fill="currentColor" opacity="0.35" />
        <circle cx="21.5" cy="21.5" r="4" fill="currentColor" />
      </svg>
      <h1>Loto Blind Test</h1>
    </div>
    <p class="tagline">Des cartons de loto dont les cases sont les titres et les artistes de votre playlist.</p>
    <nav class="tabs">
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
    <ReviewStep bind:rows {dropped} onback={() => (step = 'paste')} onnext={() => (step = 'generate')} />
  {:else}
    <GenerateStep tracks={$state.snapshot(rows)} bind:settings onback={() => (step = 'review')} />
  {/if}
  {/if}
</main>

<style>
  main {
    max-width: 60rem;
    margin: 0 auto 4rem;
    padding: 1.5rem 1rem 0;
  }
  .hero {
    position: relative;
    margin-bottom: 1.5rem;
    padding: var(--hero-padding);
    color: var(--header-text);
    background: var(--header-pattern, none), var(--header-bg);
    border-radius: var(--radius);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .logo {
    width: 2.4rem;
    height: 2.4rem;
    flex: none;
    color: var(--logo);
  }
  .theme-picker {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--header-hint);
  }
  .theme-picker select {
    padding: 0.2rem 0.5rem;
    font-size: 0.85rem;
  }
  @media (max-width: 40rem) {
    .theme-picker {
      position: static;
      justify-content: flex-end;
      margin-bottom: 0.5rem;
    }
    .tabs {
      border-radius: var(--radius);
    }
  }
  h1 {
    margin: 0;
    font-size: clamp(1.9rem, 5vw, 2.6rem);
  }
  .tagline {
    margin: 0.4rem 0 0;
    color: var(--header-hint);
  }
  .tabs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-top: 1.25rem;
    padding: 0.25rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 999px;
  }
  .tabs button {
    border-color: transparent;
  }
  .tabs button.secondary {
    background: transparent;
    color: var(--muted);
  }
  .tabs button.secondary:hover {
    color: var(--text);
    background: var(--surface-alt);
  }
  .resumed {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 1.5rem;
    padding: 0.6rem 1rem;
    background: var(--accent-soft);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
</style>
