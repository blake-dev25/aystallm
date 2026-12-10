<script lang="ts">
  import { asset } from '$app/paths';
  import { LogOut, Settings, X } from '@lucide/svelte';
  import { AI_DIFFICULTIES_BY_MODEL_SIZE } from './ai-difficulty.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import {
    LLM_TOKEN_SCORE_DISPLAY_LABELS,
    LLM_TOKEN_SCORE_DISPLAYS
  } from './llm-token-score-display.ts';
  import PencilButton from './PencilButton.svelte';
  import DeleteModelButton from './DeleteModelButton.svelte';
  import { AUTHOR_X_URL, SOURCE_CODE_URL } from '../site/site-metadata.ts';

  let { game }: { game: GameController } = $props();

  const componentId = $props.id();
  const tokenScoreSelectId = `token-score-select-${componentId}`;

  let dialog = $state<HTMLDialogElement>();

  const deletableAiDifficulties = $derived(
    AI_DIFFICULTIES_BY_MODEL_SIZE.filter(
      (difficulty) =>
        game.modelIsCached(difficulty) || game.modelDeletionStatuses[difficulty] !== 'idle'
    )
  );

  function exitQuiz(): void {
    dialog?.close();
    game.exitQuiz();
  }
</script>

<button
  type="button"
  class="icon-button"
  aria-label="Settings"
  aria-haspopup="dialog"
  onclick={() => dialog?.showModal()}
>
  <Settings size={26} aria-hidden="true" />
</button>

<dialog bind:this={dialog} aria-labelledby="settings-heading" closedby="any">
  <div class="dialog-header">
    <h2 id="settings-heading">Settings</h2>
    <button
      type="button"
      class="icon-button"
      aria-label="Close settings"
      onclick={() => dialog?.close()}
    >
      <X size={24} aria-hidden="true" />
    </button>
  </div>
  <div class="token-scores">
    <label for={tokenScoreSelectId}>Show LLM Token Scores:</label>
    <select
      id={tokenScoreSelectId}
      bind:value={
        () => game.llmTokenScoreDisplay, (display) => game.chooseLlmTokenScoreDisplay(display)
      }
    >
      {#each LLM_TOKEN_SCORE_DISPLAYS as display (display)}
        <option value={display}>{LLM_TOKEN_SCORE_DISPLAY_LABELS[display]}</option>
      {/each}
    </select>
  </div>
  {#if game.screen.name === 'quiz'}
    <div class="exit-quiz">
      <PencilButton onclick={exitQuiz}>
        <LogOut size={20} aria-hidden="true" /> Exit quiz
      </PencilButton>
      <p class="exit-explanation">
        Goes back to the main page. Your place in the quiz is saved until you close this tab.
      </p>
    </div>
    <p class="quiz-warning">Deleting the model you're playing against also ends the quiz.</p>
  {/if}
  <div class="models">
    {#each deletableAiDifficulties as difficulty (difficulty)}
      <DeleteModelButton {game} {difficulty} showModelPageLink />
    {:else}
      <p class="no-models">No models are saved on this device.</p>
    {/each}
  </div>
  <p class="open-source-credit">
    AreYouSmarterThanALargeLanguageModel.com is made possible by
    <a href={asset('third-party-licenses.txt')} target="_blank" rel="noopener">
      open source software
    </a>.
  </p>
  <p class="site-links">
    <a href={asset('legal/privacy.md')} target="_blank" rel="noopener">Privacy Policy</a>
    <span aria-hidden="true">/</span>
    <a href={asset('legal/terms.md')} target="_blank" rel="noopener">Terms of Service</a>
    <span aria-hidden="true">/</span>
    <a href={SOURCE_CODE_URL} target="_blank" rel="external noopener">Source Code</a>
  </p>
  <p class="tagline">
    Made with &lt;3 by
    <a href={AUTHOR_X_URL} target="_blank" rel="external noopener">@blake__dev</a>
    + AI
  </p>
</dialog>

<style>
  .icon-button {
    display: inline-grid;
    place-items: center;
    width: var(--touch-target-size);
    height: var(--touch-target-size);
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--color-pencil);
    cursor: pointer;
  }

  .icon-button:hover {
    background: color-mix(in srgb, var(--color-paper-rule) 45%, transparent);
  }

  .icon-button:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }

  dialog {
    width: min(32rem, calc(100vw - 2rem));
    padding: var(--space-4);
    border: 2px solid var(--color-pencil);
    border-radius: 0.75rem;
    background: var(--color-paper);
    color: var(--color-pencil);
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 0.35);
  }

  .dialog-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-block-end: var(--space-3);
  }

  h2 {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.35rem;
    font-weight: 700;
  }

  .token-scores,
  .exit-quiz {
    display: grid;
    justify-items: start;
    gap: var(--space-1);
    margin-block-end: var(--space-3);
    font-family: var(--font-family-printed);
  }

  select {
    max-width: 100%;
    min-height: 2.75rem;
    padding-inline: var(--space-2);
    border: 2px solid var(--color-pencil);
    border-radius: var(--radius);
    background: var(--color-paper);
    color: var(--color-pencil);
    font: inherit;
  }

  select:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }

  .exit-explanation {
    margin: 0;
    font-size: 0.95rem;
  }

  .models {
    display: grid;
    gap: var(--space-3);
  }

  .no-models {
    margin: 0;
    font-family: var(--font-family-printed);
  }

  .quiz-warning {
    margin: 0 0 var(--space-3);
    font-family: var(--font-family-printed);
    color: var(--color-red-pen);
  }

  .open-source-credit,
  .site-links,
  .tagline {
    margin: var(--space-2) 0 0;
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    overflow-wrap: anywhere;
  }

  .open-source-credit {
    margin-block-start: var(--space-4);
  }

  .open-source-credit a,
  .site-links a,
  .tagline a {
    color: var(--color-accent);
  }

  .tagline {
    text-align: center;
  }

  .tagline a {
    text-decoration: none;
  }

  .tagline a:hover {
    text-decoration: underline;
  }

  .open-source-credit a:focus-visible,
  .site-links a:focus-visible,
  .tagline a:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }
</style>
