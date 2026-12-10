import type { CompileOptions } from 'svelte/compiler';
import type { Connect, Plugin, UserConfig } from 'vite';

const setCrossOriginIsolationHeaders: Connect.NextHandleFunction = (_request, response, next) => {
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
};

export function crossOriginIsolation(): Plugin {
  return {
    name: 'cross-origin-isolation',
    configureServer(server) {
      server.middlewares.use(setCrossOriginIsolationHeaders);
    },
    configurePreviewServer(server) {
      server.middlewares.use(setCrossOriginIsolationHeaders);
    }
  };
}

export const svelteCompilerOptions = {
  runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
} satisfies CompileOptions;

export const inferenceBundlingOptions = {
  optimizeDeps: { include: ['@huggingface/transformers'] },
  worker: { format: 'es' }
} satisfies UserConfig;
