import type { InferenceDevice } from '../inference/inference-worker-messages.ts';

export type WebGpuAvailability = 'usable' | 'no-hardware-adapter' | 'unsupported-by-browser';

export async function detectWebGpuAvailability(): Promise<WebGpuAvailability> {
  if (!('gpu' in navigator)) {
    return 'unsupported-by-browser';
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    return adapter !== null && !adapter.info.isFallbackAdapter ? 'usable' : 'no-hardware-adapter';
  } catch {
    return 'no-hardware-adapter';
  }
}

export async function choosePreferredInferenceDevice(): Promise<InferenceDevice> {
  return (await detectWebGpuAvailability()) === 'usable' ? 'webgpu' : 'wasm';
}
