<script lang="ts">
  import { asset } from '$app/paths';
  import type { CandidateModel } from '../inference/candidate-models.ts';
  import { AI_DIFFICULTY_LABELS } from './ai-difficulty.ts';
  import GameNotice from './GameNotice.svelte';

  let {
    model,
    unknownMemory,
    touchPrimary
  }: { model: CandidateModel; unknownMemory: boolean; touchPrimary: boolean } = $props();
</script>

<GameNotice tone={unknownMemory && touchPrimary ? 'danger' : 'caution'}>
  {#if unknownMemory}
    Your browser can't tell us how much RAM this device has. Without enough free memory, running
    this AI model is likely to crash the tab or browser. If you wish to continue anyway, we
    recommend the {AI_DIFFICULTY_LABELS.easy} model.
  {:else}
    Running this AI model uses substantial memory (~{model.approximateLoadingMemoryGigabytes}GB) and
    can freeze or crash your browser/device if it doesn't have enough free memory.
  {/if}
  Save unsaved work in other tabs and apps before continuing.
  <br />
  By continuing, you agree to the
  <a href={asset('legal/terms.md')} target="_blank" rel="noopener">Terms of Service</a>.
</GameNotice>
