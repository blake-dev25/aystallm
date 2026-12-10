<script lang="ts">
  import Game from '#lib/game/Game.svelte';
  import {
    absoluteSiteUrl,
    SITE_DESCRIPTION,
    SITE_NAME,
    SOCIAL_CARD_ALT,
    SOCIAL_CARD_PATH
  } from '#lib/site/site-metadata.ts';
  import { webApplicationStructuredDataScript } from '#lib/site/structured-data.ts';

  const pageUrl = absoluteSiteUrl('/');
  const socialCardUrl = absoluteSiteUrl(SOCIAL_CARD_PATH);
</script>

<svelte:head>
  <title>{SITE_NAME}</title>
  <meta name="description" content={SITE_DESCRIPTION} />
  <link rel="canonical" href={pageUrl} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={pageUrl} />
  <meta property="og:title" content={SITE_NAME} />
  <meta property="og:description" content={SITE_DESCRIPTION} />
  <meta property="og:image" content={socialCardUrl} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={SOCIAL_CARD_ALT} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@blake__dev" />
  <meta name="twitter:title" content={SITE_NAME} />
  <meta name="twitter:description" content={SITE_DESCRIPTION} />
  <meta name="twitter:image" content={socialCardUrl} />
  <meta name="twitter:image:alt" content={SOCIAL_CARD_ALT} />
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html webApplicationStructuredDataScript()}
</svelte:head>

<Game />
