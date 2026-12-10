<script lang="ts">
  import { ArrowRight, LoaderCircle, Pencil } from '@lucide/svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { AnswerPosition } from '../questions/question-types.ts';
  import { isRecordGraded, type QuizQuestionRecord } from '../quiz/quiz-progress.ts';
  import AnswerSheet from './AnswerSheet.svelte';
  import { formatLlmTokenScore, type LlmTokenScoreDisplay } from './llm-token-score-display.ts';
  import PencilButton from './PencilButton.svelte';
  import StickyNote from './StickyNote.svelte';

  type QuestionRoundProps = {
    record: QuizQuestionRecord;
    questionNumber: number;
    questionCount: number;
    llmTokenScoreDisplay: LlmTokenScoreDisplay;
    onGrade: (playerPick: AnswerPosition) => void;
    onNext: () => void;
  };

  let {
    record,
    questionNumber,
    questionCount,
    llmTokenScoreDisplay,
    onGrade,
    onNext
  }: QuestionRoundProps = $props();

  const componentId = $props.id();
  const questionTextId = `question-text-${componentId}`;

  let selection = $state<AnswerPosition | null>(null);

  const playerHasGraded = $derived(record.playerPick !== null);
  const llmHasAnswered = $derived(record.llmPick !== null);
  const revealed = $derived(isRecordGraded(record));
  const llmAnswerIsHidden = $derived(llmHasAnswered && !revealed);
  const playerFilledPosition = $derived(record.playerPick ?? selection);
  const describeLlmChoiceScore = $derived.by(() => {
    const scores = record.llmLetterScores;
    const display = llmTokenScoreDisplay;
    return scores === null || display === 'off'
      ? undefined
      : (position: AnswerPosition) => formatLlmTokenScore(scores, position, display);
  });
  const isLastQuestion = $derived(questionNumber === questionCount);

  const focusOnMount: Attachment<HTMLElement> = (element) => {
    element.focus();
  };

  function grade(): void {
    if (selection !== null) {
      onGrade(selection);
    }
  }
</script>

{#snippet answerPickedNote()}
  <StickyNote><span aria-hidden="true">Answer<br />picked</span></StickyNote>
{/snippet}

<section class="round" aria-labelledby="round-heading">
  <h2 id="round-heading" class="round-heading" tabindex="-1" {@attach focusOnMount}>
    Question {questionNumber} of {questionCount}
  </h2>

  <p id={questionTextId} class="question-text">
    <span class="question-number">{questionNumber}.</span>
    {record.presentedQuestion.question.question}
  </p>

  <AnswerSheet
    presentedQuestion={record.presentedQuestion}
    heading="You"
    {questionTextId}
    radioGroupName="player-answer"
    filledPosition={playerFilledPosition}
    {revealed}
    onSelect={playerHasGraded ? undefined : (position) => (selection = position)}
  />

  <div class="answer-block">
    <AnswerSheet
      presentedQuestion={record.presentedQuestion}
      heading="The LLM"
      {questionTextId}
      radioGroupName="llm-answer"
      filledPosition={revealed ? record.llmPick : null}
      {revealed}
      choicesCover={llmAnswerIsHidden ? answerPickedNote : undefined}
      describeChoiceScore={describeLlmChoiceScore}
    />
    <div class="answer-footer">
      <p class="status" role="status">
        {#if !llmHasAnswered}
          <LoaderCircle class="spinner" size={20} aria-hidden="true" /> Thinking...
        {:else if !playerHasGraded}
          <span class="visually-hidden">Answer picked</span>
        {/if}
      </p>
    </div>
  </div>

  <div class="round-action">
    {#if !playerHasGraded}
      <PencilButton onclick={grade} disabled={selection === null}>
        <Pencil size={20} aria-hidden="true" /> Grade
      </PencilButton>
    {:else if !revealed}
      <p class="status" role="status">Waiting for the LLM to finish…</p>
    {:else}
      <PencilButton onclick={onNext} {@attach focusOnMount}>
        {isLastQuestion ? 'See results' : 'Next'}
        <ArrowRight size={20} aria-hidden="true" />
      </PencilButton>
    {/if}
  </div>
</section>

<style>
  .round {
    display: grid;
    gap: var(--space-4);
  }

  .round-heading {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--color-pencil);
  }

  .round-heading:focus {
    outline: none;
  }

  .question-text {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.2rem;
    line-height: var(--paper-rule-spacing);
    color: var(--color-pencil);
  }

  .question-number {
    margin-inline-end: var(--space-1);
  }

  .answer-block {
    display: grid;
    gap: var(--space-2);
  }

  .answer-footer {
    min-height: 2.75rem;
  }

  .status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 1.25rem;
    color: var(--color-pencil);
  }

  .status :global(.spinner) {
    animation: spin 1s linear infinite;
  }

  .round-action {
    display: flex;
    justify-content: center;
    min-height: 2.75rem;
  }

  @container desk (width < 612px) {
    .round {
      gap: var(--quiz-gap, var(--space-3));
    }

    .round-heading {
      line-height: 1.2;
    }

    .answer-footer,
    .status {
      min-height: 2rem;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .status :global(.spinner) {
      animation-duration: 3s;
    }
  }
</style>
