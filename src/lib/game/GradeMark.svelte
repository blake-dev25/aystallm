<script lang="ts">
  import HandDrawnGradeMark from './HandDrawnGradeMark.svelte';

  let { correct }: { correct: boolean } = $props();
</script>

<span class="grade-mark" class:correct>
  <HandDrawnGradeMark {correct} />
  <span class="visually-hidden">{correct ? 'Correct' : 'Incorrect'}</span>
</span>

<style>
  .grade-mark {
    display: inline-block;
    flex-shrink: 0;
    width: 1.9rem;
    height: 1.9rem;
    color: var(--color-red-pen);
    transform: rotate(-6deg);
  }

  .grade-mark.correct {
    color: var(--color-correct);
  }
</style>
