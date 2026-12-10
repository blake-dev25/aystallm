import {
  AutoModelForCausalLM,
  AutoTokenizer,
  env,
  type PreTrainedModel,
  type PreTrainedTokenizer,
  type ProgressInfo
} from '@huggingface/transformers';
import onnxRuntimeWebGpuFactoryUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import onnxRuntimeWebGpuBinaryUrl from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import onnxRuntimeCpuOnlyFactoryUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import onnxRuntimeCpuOnlyBinaryUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { pickHighestScoringAnswerPosition } from '../questions/answer-scoring.ts';
import {
  findAnswerLetterTokenIds,
  scoreAnswerLetters,
  type AnswerLetterTokenIds
} from './answer-letter-scoring.ts';
import { findCandidateModel } from './candidate-models.ts';
import { downloadWithProgress } from './download-with-progress.ts';
import type {
  InferenceDevice,
  InferenceWorkerRequest,
  InferenceWorkerResponse,
  ModelAnswer,
  ModelLoadProgress,
  ModelLoadReport
} from './inference-worker-messages.ts';
import { MODEL_CACHE_NAME } from './model-cache.ts';
import { createModelLoadProgressTracker } from './model-load-progress.ts';
import type { QuestionForModel } from './question-prompt.ts';
import { chooseWasmThreadCount } from './wasm-thread-count.ts';

type LoadedModel = {
  tokenizer: PreTrainedTokenizer;
  model: PreTrainedModel;
  letterTokenIds: AnswerLetterTokenIds;
};

type OnnxRuntimeBuildFiles = {
  mjs: string;
  wasm: string;
};

const ONNX_RUNTIME_BINARY_PROGRESS_KEY = 'onnx-runtime.wasm';

const ONNX_RUNTIME_BUILD_BY_DEVICE: Record<InferenceDevice, OnnxRuntimeBuildFiles> = {
  webgpu: { mjs: onnxRuntimeWebGpuFactoryUrl, wasm: onnxRuntimeWebGpuBinaryUrl },
  wasm: { mjs: onnxRuntimeCpuOnlyFactoryUrl, wasm: onnxRuntimeCpuOnlyBinaryUrl }
};

env.allowLocalModels = false;
env.cacheKey = MODEL_CACHE_NAME;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = chooseWasmThreadCount(navigator.hardwareConcurrency);
}

let onnxRuntimeBuildDevice: InferenceDevice | null = null;
let loadedModel: LoadedModel | null = null;

function send(response: InferenceWorkerResponse): void {
  postMessage(response);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function prepareOnnxRuntime(
  device: InferenceDevice,
  onDownloadProgress: (progress: ModelLoadProgress) => void
): Promise<void> {
  if (onnxRuntimeBuildDevice === device) {
    return;
  }
  if (onnxRuntimeBuildDevice !== null) {
    throw new Error(
      `This worker's ONNX Runtime was started for ${onnxRuntimeBuildDevice} and cannot switch to ${device}.`
    );
  }
  const wasmBackend = env.backends.onnx.wasm;
  if (!wasmBackend) {
    throw new Error('ONNX Runtime has no WebAssembly backend in this environment.');
  }
  const build = ONNX_RUNTIME_BUILD_BY_DEVICE[device];
  const wasmBinary = await downloadWithProgress(build.wasm, onDownloadProgress);
  wasmBackend.wasmPaths = { mjs: build.mjs };
  wasmBackend.wasmBinary = wasmBinary;
  onnxRuntimeBuildDevice = device;
}

async function unloadModel(): Promise<void> {
  const previouslyLoadedModel = loadedModel;
  loadedModel = null;
  await previouslyLoadedModel?.model.dispose();
}

async function loadModel(modelId: string, device: InferenceDevice): Promise<ModelLoadReport> {
  const candidate = findCandidateModel(modelId);
  if (!candidate) {
    throw new Error(`Unknown model: ${modelId}`);
  }
  const loadStartedAt = performance.now();
  let lastFileFinishedAt = loadStartedAt;
  const loadProgress = createModelLoadProgressTracker(candidate.q4DownloadBytes, (progress) =>
    send({ type: 'load-progress', progress })
  );

  await prepareOnnxRuntime(device, (progress) =>
    loadProgress.recordFileProgress(ONNX_RUNTIME_BINARY_PROGRESS_KEY, progress)
  );
  loadProgress.reportNow();
  await unloadModel();

  const progress_callback = (info: ProgressInfo): void => {
    if (info.status === 'progress') {
      loadProgress.recordFileProgress(info.file, {
        loadedBytes: info.loaded,
        totalBytes: info.total
      });
    } else if (info.status === 'done') {
      lastFileFinishedAt = performance.now();
      loadProgress.reportNow();
    }
  };

  const pinnedSource = { revision: candidate.revision, progress_callback };
  const tokenizer = await AutoTokenizer.from_pretrained(
    candidate.huggingFaceRepository,
    pinnedSource
  );
  const letterTokenIds = findAnswerLetterTokenIds(tokenizer);
  const model = await AutoModelForCausalLM.from_pretrained(candidate.huggingFaceRepository, {
    ...pinnedSource,
    dtype: 'q4',
    device
  });
  loadedModel = { tokenizer, model, letterTokenIds };

  const loadFinishedAt = performance.now();
  return {
    loadMilliseconds: loadFinishedAt - loadStartedAt,
    initializationMilliseconds: loadFinishedAt - lastFileFinishedAt,
    wasmThreadCount: env.backends.onnx.wasm?.numThreads ?? null
  };
}

async function answerQuestion(question: QuestionForModel): Promise<ModelAnswer> {
  if (!loadedModel) {
    throw new Error('No model is loaded.');
  }
  const startedAt = performance.now();
  const { letterScores, promptTokenCount } = await scoreAnswerLetters(
    loadedModel.tokenizer,
    loadedModel.model,
    loadedModel.letterTokenIds,
    question
  );
  const pickedPosition = pickHighestScoringAnswerPosition(letterScores);
  return {
    letterScores,
    pickedPosition,
    promptTokenCount,
    responseMilliseconds: performance.now() - startedAt
  };
}

async function respondTo(request: InferenceWorkerRequest): Promise<InferenceWorkerResponse> {
  switch (request.type) {
    case 'load':
      try {
        return { type: 'loaded', report: await loadModel(request.modelId, request.device) };
      } catch (error) {
        return { type: 'load-failed', message: describeError(error) };
      }
    case 'score':
      try {
        return {
          type: 'scored',
          requestId: request.requestId,
          answer: await answerQuestion(request.question)
        };
      } catch (error) {
        return {
          type: 'score-failed',
          requestId: request.requestId,
          message: describeError(error)
        };
      }
    case 'unload':
      try {
        await unloadModel();
        return { type: 'unloaded' };
      } catch (error) {
        return { type: 'unload-failed', message: describeError(error) };
      }
  }
}

let requestQueue: Promise<void> = Promise.resolve();

addEventListener('message', (event: MessageEvent<InferenceWorkerRequest>) => {
  requestQueue = requestQueue.then(async () => send(await respondTo(event.data)));
});
