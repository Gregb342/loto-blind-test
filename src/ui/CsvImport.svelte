<script lang="ts">
  import type { Track } from '../generator/types'
  import { csvToTracks, decodeText, guessColumns, parseCsv, type CsvTable } from '../import/csv'

  let { onimported }: { onimported: (tracks: Track[]) => void } = $props()

  let table = $state<CsvTable | undefined>()
  let fileName = $state('')
  let artistColumn = $state(-1)
  let titleColumn = $state(-1)
  let error = $state('')

  const tracks = $derived(table && artistColumn >= 0 && titleColumn >= 0 ? csvToTracks(table, artistColumn, titleColumn) : [])
  const delimiterName = $derived(
    { ',': 'virgule', ';': 'point-virgule', '\t': 'tabulation', '|': 'barre verticale' }[table?.delimiter ?? ','],
  )

  async function onchange(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]
    error = ''
    table = undefined
    if (!file) return
    fileName = file.name
    const parsed = parseCsv(decodeText(new Uint8Array(await file.arrayBuffer())))
    if (parsed.headers.length < 2 || parsed.rows.length === 0) {
      error = 'Ce fichier ne ressemble pas à un CSV avec au moins deux colonnes et une ligne de données.'
      return
    }
    const guess = guessColumns(parsed.headers)
    artistColumn = guess.artist
    titleColumn = guess.title
    table = parsed
  }
</script>

<section>
  <h2>… ou importez un fichier CSV</h2>
  <p class="hint">Export de tableur ou de service de playlist (Exportify, TuneMyMusic…). La première ligne doit contenir les noms des colonnes.</p>
  <input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" {onchange} />
  {#if error}<p class="error">{error}</p>{/if}

  {#if table}
    <p class="hint">
      {fileName} : {table.rows.length} ligne{table.rows.length > 1 ? 's' : ''}, {table.headers.length} colonnes, séparateur
      {delimiterName}.
    </p>
    <div class="columns">
      <label>
        Colonne artiste
        <select bind:value={artistColumn}>
          <option value={-1}>Choisir…</option>
          {#each table.headers as header, i (i)}<option value={i}>{header}</option>{/each}
        </select>
      </label>
      <label>
        Colonne titre
        <select bind:value={titleColumn}>
          <option value={-1}>Choisir…</option>
          {#each table.headers as header, i (i)}<option value={i}>{header}</option>{/each}
        </select>
      </label>
    </div>

    {#if tracks.length > 0}
      <table>
        <thead><tr><th>Artiste</th><th>Titre</th></tr></thead>
        <tbody>
          {#each tracks.slice(0, 5) as track, i (i)}
            <tr><td>{track.artist}</td><td>{track.title}</td></tr>
          {/each}
        </tbody>
      </table>
      {#if tracks.length > 5}<p class="hint">… et {tracks.length - 5} autres morceaux.</p>{/if}
    {/if}

    <div class="actions">
      <button disabled={tracks.length === 0} onclick={() => onimported(tracks)}>
        Relire les {tracks.length} morceaux
      </button>
    </div>
  {/if}
</section>

<style>
  .columns {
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
  select {
    font: inherit;
    padding: 0.3rem 0.5rem;
    min-width: 14rem;
  }
  table {
    margin-top: 1rem;
    border-collapse: collapse;
    width: 100%;
  }
  th,
  td {
    text-align: left;
    padding: 0.25rem 0.5rem;
    border-bottom: 1px solid #e4e1ea;
  }
  th {
    color: var(--muted);
  }
</style>
