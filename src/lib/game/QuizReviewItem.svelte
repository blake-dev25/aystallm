<script lang="ts">
  import type { AnswerPosition } from '../questions/question-types.ts';
  import { isPickCorrect, type QuizQuestionRecord } from '../quiz/quiz-progress.ts';
  import GradeMark from './GradeMark.svelte';

  let { record, questionNumber }: { record: QuizQuestionRecord; questionNumber: number } = $props();

  const playerCorrect = $derived(isPickCorrect(record, record.playerPick));
  const llmCorrect = $derived(isPickCorrect(record, record.llmPick));

  function describePick(pick: AnswerPosition | null): string {
    return pick === null ? 'No answer' : record.presentedQuestion.choices[pick];
  }
</script>

<div class="review-item">
  <p class="question-text">
    <span class="question-number">{questionNumber}.</span>
    {record.presentedQuestion.question.question}
  </p>
  <dl class="picks">
    <div class="pick">
      <dt>You</dt>
      <dd>
        {describePick(record.playerPick)}
        <GradeMark correct={playerCorrect} />
      </dd>
    </div>
    <div class="pick">
      <dt>The LLM</dt>
      <dd>
        {describePick(record.llmPick)}
        <GradeMark correct={llmCorrect} />
      </dd>
    </div>
    {#if !playerCorrect || !llmCorrect}
      <div class="pick right-answer">
        <dt>Right answer</dt>
        <dd>{record.presentedQuestion.question.correctAnswer}</dd>
      </div>
    {/if}
  </dl>
</div>

<style>
  .review-item {
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    color: var(--color-pencil);
  }

  .question-text {
    margin: 0 0 var(--space-1);
  }

  .question-number {
    margin-inline-end: var(--space-1);
  }

  .picks {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding-inline-start: var(--space-4);
  }

  .pick {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  dt {
    min-width: 8rem;
    font-family: var(--font-family-handwriting);
    font-size: 1.2rem;
    color: var(--color-red-pen);
  }

  dt::after {
    content: ':';
  }

  dd {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
  }

  .right-answer dt,
  .right-answer dd {
    color: var(--color-correct);
  }
</style>
