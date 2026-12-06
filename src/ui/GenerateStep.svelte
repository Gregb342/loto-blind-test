<script lang="ts">
  import { GenerationError, LIMITS, generateCards, validateInput } from '../generator/generate'
  import { FORMATS, filledCellCount, gridLayout, type GridFormat } from '../generator/layout'
  import type { Card, Track } from '../generator/types'
  import CardView from './CardView.svelte'
  import { browserStore, saveGeneration, type GenerationSettings } from './storage'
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

  const validation = $derived(validateInput(tracks, cardCount, { format, emptyCells }))
  const layout = $derived(gridLayout(format, emptyCells))
  const formatIds = Object.keys(FORMATS) as GridFormat[]

  function generate() {
    error = ''
    try {
      cards = generateCards({ tracks, cardCount, seed, format, emptyCells })
      // Kept to show a card by its number later, in this browser.
      const store = browserStore()
      if (store) {
        saveGeneration(store, { tracks: tracks.map(({ title, artist }) => ({ title, artist })), format, emptyCells, cardCount, seed, generatedAt: new Date().toISOString() })
      }
    } catch (e) {
      cards = []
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
      const { exportCardsPdf } = await import('../render/export-pdf')
      const blob = await exportCardsPdf(cards, { title: TITLE })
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
  label select {
    font: inherit;
    padding: 0.3rem 0.5rem;
  }
  label input:not([type='checkbox']) {
    font: inherit;
    padding: 0.3rem 0.5rem;
    width: 10rem;
  }
  .result {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    margin: 1.5rem 0 1rem;
  }
  .preview {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1rem;
    background: #f1eff4;
    border-radius: 8px;
  }
</style>
