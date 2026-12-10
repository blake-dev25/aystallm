import { choosePreferredInferenceDevice } from '../device/inference-device-selection.ts';
import {
  markModelActivityEnded,
  markModelActivityStarted
} from '../device/model-crash-tracking.ts';
import type { CandidateModel } from '../inference/candidate-models.ts';
import { createInferenceClient, type InferenceClient } from '../inference/inference-client.ts';
import type { InferenceDevice, ModelLoadProgress } from '../inference/inference-worker-messages.ts';

export type LoadedGameModel = {
  client: InferenceClient;
  device: InferenceDevice;
};

const DEVICE_ATTEMPT_ORDER: Record<InferenceDevice, readonly InferenceDevice[]> = {
  webgpu: ['webgpu', 'wasm'],
  wasm: ['wasm']
};

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function loadGameModel(
  model: CandidateModel,
  onProgress: (progress: ModelLoadProgress) => void
): Promise<LoadedGameModel> {
  const devices = DEVICE_ATTEMPT_ORDER[await choosePreferredInferenceDevice()];
  const failureMessages: string[] = [];
  markModelActivityStarted(model.id);
  try {
    for (const device of devices) {
      const client = createInferenceClient();
      try {
        await client.loadModel(model.id, device, onProgress);
        return { client, device };
      } catch (error) {
        client.terminate();
        failureMessages.push(`${device}: ${describeError(error)}`);
      }
    }
  } finally {
    markModelActivityEnded();
  }
  throw new Error(failureMessages.join(' | '));
}
