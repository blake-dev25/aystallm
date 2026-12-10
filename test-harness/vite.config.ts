import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';
import { defineConfig } from 'vite';
import {
  crossOriginIsolation,
  inferenceBundlingOptions,
  svelteCompilerOptions
} from '../vite-shared-config.ts';

const repositoryRoot = path.resolve(import.meta.dirname, '..');
const TEST_HARNESS_PORT = 5180;

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: path.join(repositoryRoot, 'node_modules', '.vite-test-harness'),
  plugins: [crossOriginIsolation(), svelte({ compilerOptions: svelteCompilerOptions })],
  ...inferenceBundlingOptions,
  server: { port: TEST_HARNESS_PORT, strictPort: true, fs: { allow: [repositoryRoot] } }
});
