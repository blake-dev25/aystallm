import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function stageBrotliWasmUnderOriginalKeys(buildDir: string, stagingDir: string): void {
  const buildFiles = readdirSync(buildDir, { recursive: true, encoding: 'utf8' });
  const wasmPaths = buildFiles.filter((path) => path.endsWith('.wasm'));
  const brotliWasmPaths = new Set(buildFiles.filter((path) => path.endsWith('.wasm.br')));

  if (wasmPaths.length === 0) {
    throw new Error(`No .wasm files found in ${buildDir}. Run the site build first.`);
  }
  const wasmPathsWithoutBrotli = wasmPaths.filter((path) => !brotliWasmPaths.has(`${path}.br`));
  if (wasmPathsWithoutBrotli.length > 0) {
    throw new Error(`Missing Brotli copies for: ${wasmPathsWithoutBrotli.join(', ')}`);
  }

  rmSync(stagingDir, { recursive: true, force: true });
  for (const wasmPath of wasmPaths) {
    const stagedPath = join(stagingDir, wasmPath);
    mkdirSync(dirname(stagedPath), { recursive: true });
    copyFileSync(join(buildDir, `${wasmPath}.br`), stagedPath);
  }
}
