import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import {
  crossOriginIsolation,
  inferenceBundlingOptions,
  svelteCompilerOptions
} from './vite-shared-config.ts';

export default defineConfig({
  plugins: [
    crossOriginIsolation(),
    sveltekit({
      compilerOptions: svelteCompilerOptions,
      adapter: adapter({ precompress: true }),
      paths: { relative: false }
    })
  ],
  ...inferenceBundlingOptions,
  server: { watch: { ignored: ['**/.tmp/**'] } }
});
