<script lang="ts">
  import type { Card } from '../generator/types'
  import { fitText } from '../render/fit-text'

  let { card, title }: { card: Card; title: string } = $props()

  const columns = $derived(card.rows[0]?.length ?? 0)
  // Narrower cells for 9 columns, so that a card keeps about the same width.
  const CELL = $derived(columns > 6 ? { width: 74, height: 74, padding: 4 } : { width: 104, height: 62, padding: 5 })
  const FONT = '600 1px system-ui, sans-serif'
  const context = document.createElement('canvas').getContext('2d')!
  context.font = FONT
  const measure = (text: string, size: number) => context.measureText(text).width * size

  function fit(label: string) {
    return fitText(label, measure, {
      width: CELL.width - 2 * CELL.padding,
      height: CELL.height - 2 * CELL.padding,
      maxFontSize: 16,
      minFontSize: 7,
    })
  }
</script>

<article class="card">
  <header>
    <strong>{title}</strong>
    <span>Carton n° {card.number}</span>
  </header>
  <div class="grid" style:--columns={columns}>
    {#each card.rows as row, r (r)}
      {#each row as element, c (c)}
        {#if element}
          {@const fitted = fit(element.label)}
          <div class="cell" style:font-size="{fitted.fontSize}px" style:width="{CELL.width}px" style:height="{CELL.height}px">
            {#each fitted.lines as line, l (l)}<span>{line}</span>{/each}
          </div>
        {:else}
          <div class="cell empty" style:width="{CELL.width}px" style:height="{CELL.height}px"></div>
        {/if}
      {/each}
    {/each}
  </div>
</article>

<style>
  .card {
    display: inline-block;
    padding: 0.75rem;
    color: var(--card-ink);
    background: var(--card-paper);
    border: 2.5px solid var(--card-frame);
    border-radius: 10px;
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 0.4rem;
  }
  header strong {
    color: var(--card-title);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--columns), auto);
    border: 1.5px solid var(--card-cell-border);
  }
  .cell {
    box-sizing: border-box;
    border: 0.5px solid var(--card-cell-border);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-weight: 600;
    line-height: 1.15;
    white-space: nowrap;
  }
  .cell.empty {
    background: var(--card-empty);
  }
</style>
