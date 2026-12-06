<script lang="ts">
  import type { ParsedLine } from '../import/pasted-text'
  import GenerateStep from './GenerateStep.svelte'
  import PasteStep from './PasteStep.svelte'
  import ReviewStep from './ReviewStep.svelte'
  import { makeRow, type TrackRow } from './tracks'

  type Step = 'paste' | 'review' | 'generate'
  let step = $state<Step>('paste')
  let rows = $state<TrackRow[]>([])

  function onparsed(lines: ParsedLine[]) {
    rows = lines.length > 0 ? lines.map((line) => makeRow(line)) : [makeRow()]
    step = 'review'
  }
</script>

<main>
  <header>
    <h1>Loto Blind Test</h1>
    <p class="hint">Des cartons de loto dont les cases sont les titres et les artistes de votre playlist.</p>
  </header>

  {#if step === 'paste'}
    <PasteStep {onparsed} />
  {:else if step === 'review'}
    <ReviewStep bind:rows onback={() => (step = 'paste')} onnext={() => (step = 'generate')} />
  {:else}
    <GenerateStep tracks={$state.snapshot(rows)} onback={() => (step = 'review')} />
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
</style>
