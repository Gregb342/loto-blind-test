<script lang="ts">
  import { GenerationError, LIMITS, generateCards, validateInput } from '../generator/generate'
  import { FORMATS, filledCellCount, gridLayout, type GridFormat } from '../generator/layout'
  import { formatDuration, simulateGames, type MilestoneStats, type SimulationResult } from '../generator/simulate'
  import type { Card, Track } from '../generator/types'
  import CardView from './CardView.svelte'
  import { browserStore, saveGeneration, type GenerationSettings } from './storage'
  import { loadTheme } from './theme'
  import { newSeed } from './tracks'

  let {
    tracks,
    settings = $bindable(),
    onback,
  }: { tracks: readonly Track[]; settings: GenerationSettings | undefined; onback: () => void } = $props()

  const TITLE = 'Loto Blind Test'
  // Starts from the saved settings, if any (read once: this component then owns them).
  const initial = settings
  let cardCount = $state(initial?.cardCount ?? 50)
  let format = $state<GridFormat>(initial?.format ?? '4x6')
  let emptyCells = $state(initial?.emptyCells ?? true)
  let seed = $state(initial?.seed ?? newSeed())

  $effect(() => {
    settings = { format, emptyCells, cardCount, seed }
  })
  let cards = $state<Card[]>([])
  let error = $state('')
  let exporting = $state(false)

  /** Seconds of each track played during the game. */
  let extractSeconds = $state(30)
  let simulation = $state<SimulationResult | undefined>(undefined)
  const milestones = $derived(
    simulation
      ? [
          { label: 'Première quine', stats: simulation.quine },
          { label: 'Première double quine', stats: simulation.doubleQuine },
          { label: 'Premier carton plein', stats: simulation.fullCard },
        ]
      : [],
  )

  function milestoneText(stats: MilestoneStats): string {
    if (stats.medianTracks === undefined) return 'souvent pas atteint avant la fin de la playlist'
    const text = `vers ${formatDuration(stats.medianTracks * extractSeconds)} (${stats.medianTracks}e morceau)`
    return stats.reachedRatio < 0.95
      ? `${text}, mais pas atteint dans ${Math.round((1 - stats.reachedRatio) * 100)} % des parties`
      : text
  }

  const validation = $derived(validateInput(tracks, cardCount, { format, emptyCells }))
  const layout = $derived(gridLayout(format, emptyCells))
  const formatIds = Object.keys(FORMATS) as GridFormat[]

  function generate() {
    error = ''
    try {
      cards = generateCards({ tracks, cardCount, seed, format, emptyCells })
      // Seeded simulation of 200 games on these cards (a few milliseconds).
      simulation = simulateGames(cards, tracks, seed)
      // Kept to show a card by its number later, in this browser.
      const store = browserStore()
      if (store) {
        saveGeneration(store, { tracks: tracks.map(({ title, artist }) => ({ title, artist })), format, emptyCells, cardCount, seed, generatedAt: new Date().toISOString() })
      }
    } catch (e) {
      cards = []
      simulation = undefined
      error = e instanceof GenerationError ? e.message : String(e)
    }
  }

  function regenerateWithNewSeed() {
    seed = newSeed()
    generate()
  }

  async function downloadPdf() {
    exporting = true
    error = ''
    try {
      // Loaded on demand: pdf-lib and the fonts stay out of the initial page.
      const [{ exportCardsPdf }, { CARD_STYLES }] = await Promise.all([
        import('../render/export-pdf'),
        import('../render/card-style'),
      ])
      // The cards take the colors of the look chosen in the menu.
      const blob = await exportCardsPdf(cards, { title: TITLE, style: CARD_STYLES[loadTheme(browserStore())] })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `cartons-loto-blind-test-${seed}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      error = `Échec de l'export PDF : ${e instanceof Error ? e.message : String(e)}`
    } finally {
      exporting = false
    }
  }
</script>

<section>
  <h2>3. Générez les cartons</h2>
  <div class="settings">
    <label>
      Format de grille
      <select bind:value={format}>
        {#each formatIds as id (id)}<option value={id}>{FORMATS[id].label}</option>{/each}
      </select>
    </label>
    <label class="checkbox">
      <input type="checkbox" bind:checked={emptyCells} />
      Cases vides
    </label>
  </div>
  <p class="hint">
    {layout.filledPerRow} cases remplies par ligne{emptyCells
      ? `, ${layout.columns - layout.filledPerRow} vides`
      : ''} : {filledCellCount(layout)} titres et artistes par carton.
  </p>

  <div class="settings">
    <label>
      Nombre de cartons
      <input type="number" min="1" max={LIMITS.maxCards} bind:value={cardCount} />
    </label>
    <label>
      Graine
      <input type="number" min="0" max="4294967295" bind:value={seed} />
    </label>
  </div>
  <p class="hint">
    La graine permet de régénérer exactement les mêmes cartons : notez-la avec la même liste de morceaux.
  </p>

  {#each validation.errors as message (message)}<p class="error">{message}</p>{/each}
  {#each validation.warnings as message (message)}<p class="warning">{message}</p>{/each}
  {#if error}<p class="error">{error}</p>{/if}

  <div class="actions">
    <button class="secondary" onclick={onback}>Retour à la liste</button>
    <button class="secondary" disabled={validation.errors.length > 0} onclick={regenerateWithNewSeed}>
      Nouvelle graine
    </button>
    <button disabled={validation.errors.length > 0} onclick={generate}>Générer</button>
  </div>

  {#if cards.length > 0}
    <div class="result">
      <p>{cards.length} carton{cards.length > 1 ? 's' : ''} générés avec la graine <strong>{seed}</strong>.</p>
      <button disabled={exporting} onclick={downloadPdf}>
        {exporting ? 'Préparation du PDF…' : 'Télécharger le PDF (2 cartons par page)'}
      </button>
    </div>
    <div class="duration">
      <h3>Durée estimée</h3>
      <div class="extract">
        Extraits de
        <label class="checkbox"><input type="radio" bind:group={extractSeconds} value={30} /> 30 s</label>
        <label class="checkbox"><input type="radio" bind:group={extractSeconds} value={60} /> 1 min</label>
      </div>
      <ul>
        <li>Playlist entière : {formatDuration(tracks.length * extractSeconds)} ({tracks.length} morceaux)</li>
        {#each milestones as m (m.label)}<li>{m.label} : {milestoneText(m.stats)}</li>{/each}
      </ul>
      <p class="hint">Médianes sur 200 parties simulées avec ces cartons, tous en jeu.</p>
    </div>
    <div class="preview">
      {#each cards as card (card.number)}
        <CardView {card} title={TITLE} />
      {/each}
    </div>
  {/if}
</section>

<style>
  .settings {
    display: flex;
    gap: 1.5rem;
    flex-wrap: wrap;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-weight: 600;
  }
  label.checkbox {
    flex-direction: row;
    align-items: center;
    align-self: flex-end;
    gap: 0.5rem;
    padding-bottom: 0.35rem;
  }
  label input:not([type='checkbox'], [type='radio']) {
    width: 10rem;
  }
  .result {
    padding: 0.75rem 1rem;
    background: var(--accent-soft);
    border-radius: var(--radius-small);
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    justify-content: space-between;
    margin: 1.5rem 0 1rem;
  }
  .result p {
    margin: 0;
  }
  .duration {
    margin-bottom: 1.5rem;
    padding: 0.75rem 1rem;
    background: var(--surface-alt);
    border-radius: var(--radius-small);
  }
  .duration h3 {
    margin: 0 0 0.5rem;
  }
  .extract {
    display: flex;
    gap: 1rem;
    align-items: center;
  }
  .extract label {
    font-weight: normal;
  }
  .duration ul {
    margin: 0.5rem 0 0;
  }
  .preview {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1rem;
    background: var(--surface-alt);
    border-radius: var(--radius-small);
    justify-content: center;
  }
</style>
