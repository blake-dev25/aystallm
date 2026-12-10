<script lang="ts">
  import { asset } from '$app/paths';
  import { onMount } from 'svelte';
  import { markModelActivityEnded } from '../device/model-crash-tracking.ts';
  import Desk from './Desk.svelte';
  import { GameController } from './game-controller.svelte.ts';
  import ModelLoadingScreen from './ModelLoadingScreen.svelte';
  import PaperPage from './PaperPage.svelte';
  import QuestionScreen from './QuestionScreen.svelte';
  import QuizSetupScreen from './QuizSetupScreen.svelte';
  import ResultsScreen from './ResultsScreen.svelte';
  import SettingsDialog from './SettingsDialog.svelte';
  import StartScreen from './StartScreen.svelte';

  const game = new GameController(asset('question-pool.json'));

  const settingsAvailable = $derived(
    game.screen.name !== 'preparing' && game.screen.name !== 'loading-model'
  );

  onMount(() => {
    void game.initialize();
    return () => game.destroy();
  });
</script>

<svelte:window onpagehide={markModelActivityEnded} />

{#snippet settingsButton()}
  <SettingsDialog {game} />
{/snippet}

<Desk>
  {#if game.screen.name === 'results'}
    <ResultsScreen {game} firstPageMarginDoodle={settingsButton} />
  {:else}
    <PaperPage
      marginDoodle={settingsAvailable ? settingsButton : undefined}
      marginDoodleSharesFirstRow={game.screen.name === 'quiz'}
    >
      {#if game.screen.name === 'start'}
        <StartScreen {game} />
      {:else if game.screen.name === 'setup'}
        <QuizSetupScreen {game} />
      {:else if game.screen.name === 'loading-model'}
        <ModelLoadingScreen
          modelWasCached={game.screen.modelWasCached}
          progress={game.screen.progress}
          webGpuFailed={game.screen.webGpuFailed}
        />
      {:else if game.screen.name === 'quiz'}
        <QuestionScreen {game} />
      {/if}
    </PaperPage>
  {/if}
</Desk>
