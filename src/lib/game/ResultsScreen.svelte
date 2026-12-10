<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { QuizProgress, QuizQuestionRecord } from '../quiz/quiz-progress.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import PaginatedPaperPages from './PaginatedPaperPages.svelte';
  import QuizReviewItem from './QuizReviewItem.svelte';
  import ResultsSummary from './ResultsSummary.svelte';

  type ResultsBlock =
    | { kind: 'summary'; quiz: QuizProgress }
    | { kind: 'review-heading' }
    | { kind: 'review-item'; record: QuizQuestionRecord; questionNumber: number };

  let { game, firstPageMarginDoodle }: { game: GameController; firstPageMarginDoodle?: Snippet } =
    $props();

  const quiz = $derived(game.quiz);

  const resultsBlocks = $derived<ResultsBlock[]>(
    quiz === null
      ? []
      : [
          { kind: 'summary', quiz },
          { kind: 'review-heading' },
          ...quiz.records.map((record, index): ResultsBlock => ({
            kind: 'review-item',
            record,
            questionNumber: index + 1
          }))
        ]
  );

  function resultsBlockKey(block: ResultsBlock): string {
    return block.kind === 'review-item'
      ? `review-${block.record.presentedQuestion.question.id}`
      : block.kind;
  }
</script>

{#if quiz}
  <h1 class="visually-hidden">Results</h1>
  <PaginatedPaperPages
    blocks={resultsBlocks}
    blockKey={resultsBlockKey}
    keepWithNext={(block) => block.kind === 'review-heading'}
    {firstPageMarginDoodle}
  >
    {#snippet renderBlock(block)}
      {#if block.kind === 'summary'}
        <ResultsSummary {game} quiz={block.quiz} />
      {:else if block.kind === 'review-heading'}
        <h2 class="review-heading">Your graded quiz</h2>
      {:else}
        <QuizReviewItem record={block.record} questionNumber={block.questionNumber} />
      {/if}
    {/snippet}
  </PaginatedPaperPages>
{/if}

<style>
  .review-heading {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--color-pencil);
  }
</style>
