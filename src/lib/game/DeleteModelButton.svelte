<script lang="ts">
  import { Trash2 } from '@lucide/svelte';
  import { buildModelPageUrl } from '../inference/candidate-models.ts';
  import { formatDownloadSize } from './byte-size-formatting.ts';
  import {
    AI_DIFFICULTY_LABELS,
    MODEL_BY_AI_DIFFICULTY,
    type AiDifficulty
  } from './ai-difficulty.ts';
  import type { GameController, ModelDeletionStatus } from './game-controller.svelte.ts';
  import PencilButton from './PencilButton.svelte';

  let {
    game,
    difficulty,
    showModelPageLink = false
  }: { game: GameController; difficulty: AiDifficulty; showModelPageLink?: boolean } = $props();

  const deletionStatus = $derived(game.modelDeletionStatuses[difficulty]);
  const label = $derived(AI_DIFFICULTY_LABELS[difficulty]);
  const model = $derived(MODEL_BY_AI_DIFFICULTY[difficulty]);
  const downloadSize = $derived(formatDownloadSize(model.q4DownloadBytes));
  const modelPageUrl = $derived(buildModelPageUrl(model));
  const statusMessages = $derived<Record<ModelDeletionStatus, string>>({
    idle: '',
    deleting: `Deleting the ${label} model…`,
    deleted: `The ${label} model was deleted from this device.`,
    failed: `The ${label} model could not be deleted. Please try again.`
  });
</script>

<div class="delete-model">
  {#if deletionStatus !== 'deleted'}
    <PencilButton
      onclick={() => game.deleteDownloadedModel(difficulty)}
      disabled={deletionStatus === 'deleting'}
    >
      <Trash2 size={20} aria-hidden="true" /> Delete {label} model ({downloadSize})
    </PencilButton>
    {#if showModelPageLink}
      <a class="model-page-link" href={modelPageUrl} target="_blank" rel="external noopener">
        {modelPageUrl}
      </a>
    {/if}
  {/if}
  <p class="status" class:failed={deletionStatus === 'failed'} role="status">
    {statusMessages[deletionStatus]}
  </p>
</div>

<style>
  .delete-model {
    display: grid;
    justify-items: start;
    gap: var(--space-1);
  }

  .model-page-link {
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    color: var(--color-accent);
    overflow-wrap: anywhere;
  }

  .model-page-link:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }

  .status {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    color: var(--color-pencil);
  }

  .status.failed {
    color: var(--color-red-pen);
  }
</style>
