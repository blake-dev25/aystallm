<script lang="ts">
  import { RotateCcw } from '@lucide/svelte';
  import {
    countLlmCorrect,
    countPlayerCorrect,
    decideQuizOutcome,
    type QuizProgress
  } from '../quiz/quiz-progress.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import PencilButton from './PencilButton.svelte';
  import DeleteModelButton from './DeleteModelButton.svelte';

  let { game, quiz }: { game: GameController; quiz: QuizProgress } = $props();

  const playerCorrect = $derived(countPlayerCorrect(quiz));
  const llmCorrect = $derived(countLlmCorrect(quiz));
  const questionCount = $derived(quiz.records.length);
  const outcome = $derived(decideQuizOutcome(quiz));
  const aiDifficulty = $derived(quiz.settings.aiDifficulty);
  const showDeleteModelButton = $derived(
    game.modelIsCached(aiDifficulty) || game.modelDeletionStatuses[aiDifficulty] !== 'idle'
  );
</script>

<div class="results-summary">
  <div class="scores">
    <div class="score">
      <h2>You</h2>
      <p class="circled-score">
        {playerCorrect}/{questionCount}<span class="visually-hidden"> correct</span>
      </p>
    </div>
    <div class="score">
      <h2>The LLM</h2>
      <p class="circled-score">
        {llmCorrect}/{questionCount}<span class="visually-hidden"> correct</span>
      </p>
    </div>
  </div>

  <p class="outcome">
    {#if outcome === 'player-wins'}
      Congratulations, you <span class="are">are</span> smarter than a large language model!
    {:else if outcome === 'llm-wins'}
      Sorry, you <span class="are-not">are not</span> smarter than a large language model!
    {:else}
      You tied with the large language model!
    {/if}
  </p>

  <div class="actions">
    <div class="play-again">
      <PencilButton onclick={() => game.playAgain()}>
        <RotateCcw size={20} aria-hidden="true" /> Play again?
      </PencilButton>
      <p class="play-again-note">
        Questions are randomized from a pool of {game.questionPoolSize}
      </p>
    </div>
    {#if showDeleteModelButton}
      <DeleteModelButton {game} difficulty={aiDifficulty} />
    {/if}
  </div>
</div>

<style>
  .results-summary {
    display: grid;
    gap: var(--space-5);
    padding-block-end: var(--space-3);
  }

  .scores {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .score {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    text-align: center;
  }

  h2 {
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 1.75rem;
    font-weight: 400;
    color: var(--color-pencil);
  }

  .circled-score {
    display: grid;
    place-items: center;
    width: 8.5rem;
    height: 6rem;
    margin: 0;
    border: 3px solid var(--color-red-pen);
    border-radius: 52% 48% 55% 45% / 50% 55% 45% 50%;
    font-family: var(--font-family-handwriting);
    font-size: 2.75rem;
    color: var(--color-red-pen);
    transform: rotate(-4deg);
  }

  .play-again {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
  }

  .play-again-note {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    color: var(--color-pencil-light);
  }

  .outcome {
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 2.25rem;
    line-height: 1.3;
    text-align: center;
    color: var(--color-pencil);
  }

  .are {
    color: var(--color-correct);
  }

  .are-not {
    color: var(--color-incorrect);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    justify-content: space-between;
    gap: var(--space-4);
  }

  @container desk (width < 612px) {
    .outcome {
      font-size: 1.6rem;
    }
  }

  @container desk (width < 30rem) {
    .circled-score {
      width: 6.5rem;
      height: 4.75rem;
      font-size: 2.1rem;
    }
  }
</style>
