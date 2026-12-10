<script lang="ts">
  import { Download, Play, RotateCcw } from '@lucide/svelte';
  import { describeMemoryRequirement } from '../device/device-memory-check.ts';
  import { MODEL_BY_AI_DIFFICULTY } from './ai-difficulty.ts';
  import { formatDownloadSize } from './byte-size-formatting.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import GameNotice from './GameNotice.svelte';
  import PencilButton from './PencilButton.svelte';
  import ModelRunWarning from './ModelRunWarning.svelte';

  let { game }: { game: GameController } = $props();

  const readiness = $derived(game.deviceReadiness);
  const quizAi = $derived(
    game.quizInProgress && game.findAiOption(game.quizInProgress.settings.aiDifficulty)
  );
</script>

<section class="start-screen" aria-labelledby="start-heading">
  <h1 id="start-heading">Are You Smarter Than a Large Language Model?</h1>

  <p class="directions">
    <strong>Directions:</strong> Answer 20 multiple-choice questions while a language model running
    on your own device answers the same ones. Fill in a bubble, then press <em>Grade</em> to see how you
    both did.
  </p>

  {#if readiness?.previousPageCrashed}
    <GameNotice tone="danger" role="alert">
      The last attempt to run the model appears to have crashed this page.
    </GameNotice>
  {/if}

  {#if game.startError}
    <GameNotice tone="danger" role="alert">{game.startError}</GameNotice>
  {/if}

  {#if readiness?.browserCanRunModel && game.shouldSuggestHardwareAcceleration}
    <GameNotice tone="caution">
      Heads up: your browser isn't letting this page use your graphics card, so the AI will run on
      your processor instead, which is a lot slower. If hardware acceleration is turned off in your
      browser's settings, turning it on will help the AI answer much faster.
    </GameNotice>
  {/if}

  {#if readiness && !readiness.browserCanRunModel}
    <GameNotice tone="danger">
      Sorry, this browser can't run the model. Please open this page in an up-to-date browser.
    </GameNotice>
  {:else if readiness && game.everyModelLacksMemory}
    <GameNotice tone="danger">{describeMemoryRequirement(MODEL_BY_AI_DIFFICULTY.easy)}</GameNotice>
  {:else if readiness && game.questionsAreLoaded}
    {#if quizAi && game.canContinueQuiz}
      <ModelRunWarning
        model={quizAi.model}
        unknownMemory={quizAi.memoryVerdict === 'unknown'}
        touchPrimary={readiness.isTouchPrimary}
      />
    {/if}
    <div class="actions">
      {#if quizAi && game.canContinueQuiz}
        <PencilButton onclick={() => game.continueQuiz()}>
          {#if quizAi.needsDownload}
            <Download size={22} aria-hidden="true" /> Download & Continue
          {:else}
            <Play size={22} aria-hidden="true" /> Continue
          {/if}
        </PencilButton>
      {/if}
      <PencilButton onclick={() => game.openSetup()}>
        {#if quizAi}
          <RotateCcw size={22} aria-hidden="true" /> New quiz
        {:else}
          <Play size={22} aria-hidden="true" /> Play
        {/if}
      </PencilButton>
    </div>
    {#if quizAi && game.canContinueQuiz && quizAi.needsDownload}
      <p class="download-note">
        Continuing needs a {formatDownloadSize(quizAi.model.q4DownloadBytes)} model download.
      </p>
    {/if}
  {/if}
</section>

<style>
  .start-screen {
    display: grid;
    justify-items: start;
    gap: var(--space-4);
    max-width: 44rem;
  }

  h1 {
    justify-self: center;
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 3.25rem;
    font-weight: 400;
    line-height: 1.15;
    text-align: center;
    color: var(--color-red-pen);
  }

  @container desk (width < 612px) {
    h1 {
      font-size: 2.25rem;
    }
  }

  .directions,
  .download-note {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    line-height: var(--paper-rule-spacing);
    color: var(--color-pencil);
  }

  .download-note {
    font-size: 0.95rem;
  }

  .actions {
    justify-self: center;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-3);
  }
</style>
