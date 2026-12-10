import {
  absoluteSiteUrl,
  AUTHOR_NAME,
  AUTHOR_X_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SOCIAL_CARD_PATH
} from './site-metadata.ts';

const WEB_APPLICATION_STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  url: absoluteSiteUrl('/'),
  description: SITE_DESCRIPTION,
  image: absoluteSiteUrl(SOCIAL_CARD_PATH),
  applicationCategory: 'GameApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires a modern web browser with WebAssembly support.',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  author: { '@type': 'Organization', name: AUTHOR_NAME, sameAs: [AUTHOR_X_URL] }
};

export function webApplicationStructuredDataScript(): string {
  const json = JSON.stringify(WEB_APPLICATION_STRUCTURED_DATA).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}
