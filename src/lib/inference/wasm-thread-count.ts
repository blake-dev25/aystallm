export const WASM_THREAD_COUNT_TARGET = 4;

export function chooseWasmThreadCount(logicalProcessorCount: number): number {
  return Math.max(1, Math.min(WASM_THREAD_COUNT_TARGET, logicalProcessorCount));
}
