<script lang="ts">
  import { findCurrentRecord } from '../quiz/quiz-progress.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import QuestionRound from './QuestionRound.svelte';
  import QuizProgressBoxes from './QuizProgressBoxes.svelte';

  let { game }: { game: GameController } = $props();

  const quiz = $derived(game.quiz);
  const record = $derived(quiz && findCurrentRecord(quiz));
</script>

{#if quiz && record}
  <div class="question-screen">
    <QuizProgressBoxes {quiz} />
    {#key quiz.currentIndex}
      <QuestionRound
        {record}
        questionNumber={quiz.currentIndex + 1}
        questionCount={quiz.records.length}
        llmTokenScoreDisplay={game.llmTokenScoreDisplay}
        onGrade={(playerPick) => game.gradePlayerAnswer(playerPick)}
        onNext={() => game.goToNextQuestion()}
      />
    {/key}
  </div>
{/if}

<style>
  .question-screen {
    display: grid;
    gap: var(--space-4);
  }

  @container desk (width < 612px) {
    .question-screen {
      gap: var(--space-3);
    }
  }
</style>
