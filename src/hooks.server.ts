import type { Handle, ResolveOptions } from '@sveltejs/kit/hooks';

const preloadScriptsStylesAndWoff2Fonts: ResolveOptions['preload'] = ({ type, path }) =>
  type === 'js' || type === 'css' || (type === 'font' && path.endsWith('.woff2'));

export const handle: Handle = ({ event, resolve }) =>
  resolve(event, { preload: preloadScriptsStylesAndWoff2Fonts });
