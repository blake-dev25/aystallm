<script lang="ts">
  import '#lib/styles/design-variables.css';
  import { asset } from '$app/paths';
  import { SITE_NAME, SITE_THEME_COLOR } from '#lib/site/site-metadata.ts';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={asset('favicon.ico')} sizes="32x32" />
  <link rel="icon" href={asset('favicon.svg')} type="image/svg+xml" />
  <link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} />
  <link rel="manifest" href={asset('site.webmanifest')} />
  <meta name="theme-color" content={SITE_THEME_COLOR} />
  <meta property="og:site_name" content={SITE_NAME} />
</svelte:head>

{@render children()}
