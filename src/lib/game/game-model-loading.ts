import { choosePreferredInferenceDevice } from '../device/inference-device-selection.ts';
import {
  markModelActivityEnded,
  markModelActivityStarted
} from '../device/model-crash-tracking.ts';
import type { CandidateModel } from '../inference/candidate-models.ts';
import { createInferenceClient, type InferenceClient } from '../inference/inference-client.ts';
import type { InferenceDevice, ModelLoadProgress } from '../inference/inference-worker-messages.ts';
import type { QuestionForModel } from '../inference/question-prompt.ts';

export type LoadedGameModel = {
  client: InferenceClient;
  device: InferenceDevice;
};

export type GameModelLoadListeners = {
  onProgress: (progress: ModelLoadProgress) => void;
  onWebGpuFailed: () => void;
};

const DEVICE_ATTEMPT_ORDER: Record<InferenceDevice, readonly InferenceDevice[]> = {
  webgpu: ['webgpu', 'wasm'],
  wasm: ['wasm']
};

const WEBGPU_TEST_QUESTION: QuestionForModel = {
  questionText: 'What color is the sky on a clear day?',
  choices: ['Green', 'Blue', 'Red', 'Yellow']
};

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function loadAndTestModel(
  client: InferenceClient,
  model: CandidateModel,
  device: InferenceDevice,
  onProgress: (progress: ModelLoadProgress) => void
): Promise<void> {
  await client.loadModel(model.id, device, onProgress);
  if (device === 'webgpu') {
    await client.answerQuestion(WEBGPU_TEST_QUESTION);
  }
}

export async function loadGameModel(
  model: CandidateModel,
  { onProgress, onWebGpuFailed }: GameModelLoadListeners
): Promise<LoadedGameModel> {
  const devices = DEVICE_ATTEMPT_ORDER[await choosePreferredInferenceDevice()];
  const failureMessages: string[] = [];
  markModelActivityStarted(model.id);
  try {
    for (const device of devices) {
      const client = createInferenceClient();
      try {
        await loadAndTestModel(client, model, device, onProgress);
        return { client, device };
      } catch (error) {
        client.terminate();
        failureMessages.push(`${device}: ${describeError(error)}`);
        if (device === 'webgpu') {
          onWebGpuFailed();
        }
      }
    }
  } finally {
    markModelActivityEnded();
  }
  throw new Error(failureMessages.join(' | '));
}
