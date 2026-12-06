<script lang="ts">
  import { FORMATS } from '../generator/layout'
  import type { Card, CardElement } from '../generator/types'
  import CardView from './CardView.svelte'
  import { findCard, regenerate } from './game-master'
  import { browserStore, loadGeneration } from './storage'

  let { title }: { title: string } = $props()

  const store = browserStore()
  const generation = store ? loadGeneration(store) : undefined
  const { cards, loadError } = load()

  function load(): { cards: Card[]; loadError: string } {
    if (!generation) return { cards: [], loadError: '' }
    try {
      return { cards: regenerate(generation), loadError: '' }
    } catch (e) {
      return { cards: [], loadError: e instanceof Error ? e.message : String(e) }
    }
  }

  let number = $state<number | undefined>(undefined)
  const card = $derived(number === undefined ? undefined : findCard(cards, number))
  const elements = $derived(card ? card.rows.flat().filter((e): e is CardElement => e !== null) : [])
  const titles = $derived(elements.filter((e) => e.kind === 'title').map((e) => e.label))
  const artists = $derived(elements.filter((e) => e.kind === 'artist').map((e) => e.label))

  const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
</script>

<section>
  <h2>Afficher un carton</h2>
  {#if !generation}
    <p class="warning">
      Aucune génération dans ce navigateur. L'écran MJ ne fonctionne que sur l'appareil et le navigateur qui ont
      généré les cartons.
    </p>
  {:else if loadError}
    <p class="error">Impossible de retrouver les cartons : {loadError}</p>
  {:else}
    <p class="hint">
      Dernière génération : {cards.length} cartons, {FORMATS[generation.format].label}, {generation.emptyCells
        ? 'avec'
        : 'sans'} cases vides, graine {generation.seed}, le {dateFormat.format(new Date(generation.generatedAt))}.
    </p>
    <label>
      Numéro du carton
      <input type="number" min="1" max={cards.length} bind:value={number} placeholder="1 à {cards.length}" />
    </label>

    {#if number !== undefined && number !== null && !card}
      <p class="error">Pas de carton n° {number} : les numéros vont de 1 à {cards.length}.</p>
    {/if}

    {#if card}
      <div class="card">
        <CardView {card} {title} />
      </div>
      <div class="lists">
        <div>
          <h3>Titres ({titles.length})</h3>
          <ul>{#each titles as label (label)}<li>{label}</li>{/each}</ul>
        </div>
        <div>
          <h3>Artistes ({artists.length})</h3>
          <ul>{#each artists as label (label)}<li>{label}</li>{/each}</ul>
        </div>
      </div>
      <p class="hint">
        Rappel : une case artiste se marque dès qu'un morceau de cet artiste est passé. Le MJ vérifie lui-même les
        cases marquées.
      </p>
    {/if}
  {/if}
</section>

<style>
  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-weight: 600;
    margin: 1rem 0;
  }
  label input {
    font: inherit;
    font-size: 1.5rem;
    padding: 0.3rem 0.5rem;
    width: 8rem;
  }
  .card {
    padding: 1rem;
    background: #f1eff4;
    border-radius: 8px;
    overflow-x: auto;
  }
  .lists {
    display: flex;
    gap: 3rem;
    flex-wrap: wrap;
  }
  ul {
    padding-left: 1.2rem;
    margin-top: 0;
  }
</style>
