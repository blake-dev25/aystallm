<script lang="ts">
  import type { ModelLoadProgress } from '../inference/inference-worker-messages.ts';
  import { formatMegabytes } from './byte-size-formatting.ts';

  let {
    modelWasCached,
    progress,
    webGpuFailed
  }: { modelWasCached: boolean; progress: ModelLoadProgress | null; webGpuFailed: boolean } =
    $props();

  const isDownloading = $derived(
    !modelWasCached && progress !== null && progress.loadedBytes < progress.totalBytes
  );
</script>

<section class="loading-screen" aria-labelledby="loading-heading">
  <h1 id="loading-heading">Getting the LLM ready…</h1>
  {#if webGpuFailed}
    <p class="fallback-notice" role="alert">WebGPU error, falling back to WebAssembly</p>
  {/if}
  {#if progress && isDownloading}
    <progress value={progress.loadedBytes} max={progress.totalBytes}></progress>
    <p role="status">
      Downloading {formatMegabytes(progress.loadedBytes)} of {formatMegabytes(progress.totalBytes)}
    </p>
  {:else}
    <progress></progress>
    <p role="status">
      {progress ? 'Loading the model into memory…' : 'Starting…'}
    </p>
  {/if}
  <p class="tip">This can take a minute. Keep this tab open.</p>
</section>

<style>
  .loading-screen {
    display: grid;
    gap: var(--space-3);
    max-width: 36rem;
  }

  h1 {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 2.25rem;
    font-weight: 700;
    color: var(--color-pencil);
  }

  @container desk (width < 612px) {
    h1 {
      font-size: 1.5rem;
    }
  }

  progress {
    width: 100%;
    height: 1.25rem;
    accent-color: var(--color-pencil);
  }

  p {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    color: var(--color-pencil);
  }

  .fallback-notice {
    font-weight: 700;
  }

  .tip {
    font-size: 0.95rem;
    color: var(--color-pencil-light);
  }
</style>
