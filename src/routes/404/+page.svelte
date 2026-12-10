<script lang="ts">
  import { resolve } from '$app/paths';
  import Desk from '#lib/game/Desk.svelte';
  import PaperPage from '#lib/game/PaperPage.svelte';
  import { SITE_NAME } from '#lib/site/site-metadata.ts';
</script>

<svelte:head>
  <title>Page not found | {SITE_NAME}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<Desk>
  <PaperPage>
    <section class="not-found" aria-labelledby="not-found-heading">
      <h1 id="not-found-heading">404</h1>
      <p>Page not found.</p>
      <a href={resolve('/')}>Back to the quiz</a>
    </section>
  </PaperPage>
</Desk>

<style>
  .not-found {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    text-align: center;
  }

  h1 {
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 5rem;
    font-weight: 400;
    line-height: 1.15;
    color: var(--color-red-pen);
  }

  p,
  a {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    line-height: var(--paper-rule-spacing);
    color: var(--color-pencil);
  }
</style>
