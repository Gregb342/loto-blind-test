<script lang="ts">
  import { buildElements } from '../generator/elements'
  import { LIMITS } from '../generator/generate'
  import { MIN_ELEMENTS } from '../generator/layout'
  import { duplicateKeys, makeRow, type TrackRow } from './tracks'

  let {
    rows = $bindable(),
    dropped = [],
    onback,
    onnext,
  }: { rows: TrackRow[]; dropped?: readonly TrackRow[]; onback: () => void; onnext: () => void } = $props()

  const duplicates = $derived(duplicateKeys(rows))
  const incomplete = $derived(rows.filter((r) => r.title.trim() === '' || r.artist.trim() === '').length)
  const elementCount = $derived(buildElements(rows).length)
  const blocking = $derived(
    incomplete > 0 || rows.length > LIMITS.maxTracks || elementCount < MIN_ELEMENTS,
  )

  function swap(row: TrackRow) {
    ;[row.title, row.artist] = [row.artist, row.title]
  }
  function swapAll() {
    for (const row of rows) swap(row)
  }
  function remove(row: TrackRow) {
    rows = rows.filter((r) => r.key !== row.key)
  }
  function removeDuplicates() {
    rows = rows.filter((r) => !duplicates.has(r.key))
  }
  function add() {
    rows.push(makeRow())
  }
</script>

<section>
  <h2>2. Relisez la liste</h2>
  <p class="hint">
    Corrigez le découpage, retirez les mentions parasites (« Remastered 2011 », « Official Video »)
    et supprimez les doublons.
  </p>

  <div class="toolbar">
    <button class="secondary" onclick={swapAll}>Inverser titre et artiste partout</button>
    {#if duplicates.size > 0}
      <button class="secondary" onclick={removeDuplicates}>{duplicates.size > 1 ? `Supprimer les ${duplicates.size} doublons` : 'Supprimer le doublon'}</button>
    {/if}
  </div>

  <table>
    <thead>
      <tr><th>#</th><th>Artiste</th><th>Titre</th><th></th></tr>
    </thead>
    <tbody>
      {#each rows as row, i (row.key)}
        <tr class:warn={!row.split || duplicates.has(row.key)}>
          <td class="num">{i + 1}</td>
          <td><input bind:value={row.artist} class:empty={row.artist.trim() === ''} aria-label="Artiste" /></td>
          <td><input bind:value={row.title} class:empty={row.title.trim() === ''} aria-label="Titre" /></td>
          <td class="row-actions">
            <button class="icon" title="Inverser titre et artiste" onclick={() => swap(row)}>⇄</button>
            <button class="icon" title="Supprimer" onclick={() => remove(row)}>✕</button>
          </td>
        </tr>
        {#if !row.split}
          <tr class="note"><td></td><td colspan="3">Pas de séparateur « - » : vérifiez l'artiste.</td></tr>
        {:else if duplicates.has(row.key)}
          <tr class="note"><td></td><td colspan="3">Doublon d'une ligne précédente.</td></tr>
        {/if}
      {/each}
    </tbody>
  </table>
  <button class="secondary" onclick={add}>+ Ajouter un morceau</button>

  <p class="summary">
    {rows.length} morceau{rows.length > 1 ? 'x' : ''}, {elementCount} titres et artistes distincts.
  </p>
  {#if rows.length > LIMITS.maxTracks}
    <p class="error">{LIMITS.maxTracks} morceaux au maximum : retirez-en {rows.length - LIMITS.maxTracks}.</p>
  {/if}
  {#if dropped.length > 0}
    <div class="warning dropped">
      <p>
        La playlist dépassait {LIMITS.maxTracks} morceaux : seuls les {LIMITS.maxTracks} premiers ont été gardés,
        {dropped.length} morceau{dropped.length > 1 ? 'x n’ont' : ' n’a'} pas été ajouté{dropped.length > 1 ? 's' : ''}.
      </p>
      <details>
        <summary>Voir {dropped.length > 1 ? `les ${dropped.length} morceaux écartés` : 'le morceau écarté'}</summary>
        <ol start={LIMITS.maxTracks + 1}>
          {#each dropped as row (row.key)}
            <li>{row.artist || '?'} – {row.title || '?'}</li>
          {/each}
        </ol>
      </details>
    </div>
  {/if}
  {#if incomplete > 0}
    <p class="error">{incomplete} ligne{incomplete > 1 ? 's' : ''} sans titre ou sans artiste.</p>
  {/if}
  {#if elementCount < MIN_ELEMENTS}
    <p class="error">Il faut au moins {MIN_ELEMENTS} titres et artistes distincts pour remplir un carton (3×9 avec cases vides).</p>
  {/if}
  {#if rows.length < LIMITS.recommendedMinTracks && !blocking}
    <p class="warning">Moins de {LIMITS.recommendedMinTracks} morceaux : les parties seront courtes.</p>
  {/if}

  <div class="actions">
    <button class="secondary" onclick={onback}>Retour</button>
    <button disabled={blocking} onclick={onnext}>Continuer</button>
  </div>
</section>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 1rem 0;
  }
  th {
    text-align: left;
    font-weight: 600;
    color: var(--muted);
  }
  td {
    padding: 0.15rem 0.25rem;
  }
  td input {
    width: 100%;
    box-sizing: border-box;
    padding: 0.3rem 0.5rem;
  }
  tbody tr:not(.note):hover td {
    background: var(--surface-alt);
  }
  input.empty {
    border-color: var(--error);
    background: var(--error-bg);
  }
  tr.warn input {
    background: var(--warning-bg);
  }
  tr.note td {
    font-size: 0.85rem;
    color: var(--warning);
    padding-top: 0;
  }
  .num {
    color: var(--muted);
    text-align: right;
    width: 2.5rem;
  }
  .row-actions {
    white-space: nowrap;
    width: 5rem;
  }
  .dropped p {
    margin: 0 0 0.4rem;
  }
  .dropped ol {
    margin: 0.4rem 0 0;
    max-height: 16rem;
    overflow-y: auto;
  }
  .dropped summary {
    cursor: pointer;
    font-weight: 600;
  }
  .toolbar {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
</style>
