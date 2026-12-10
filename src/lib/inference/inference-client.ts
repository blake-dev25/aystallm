import type {
  InferenceDevice,
  InferenceWorkerRequest,
  InferenceWorkerResponse,
  ModelAnswer,
  ModelLoadProgress,
  ModelLoadReport
} from './inference-worker-messages.ts';
import type { QuestionForModel } from './question-prompt.ts';

export type InferenceClient = {
  loadModel(
    modelId: string,
    device: InferenceDevice,
    onProgress: (progress: ModelLoadProgress) => void
  ): Promise<ModelLoadReport>;
  answerQuestion(question: QuestionForModel): Promise<ModelAnswer>;
  unloadModel(): Promise<void>;
  terminate(): void;
};

type PendingLoad = PromiseWithResolvers<ModelLoadReport> & {
  onProgress: (progress: ModelLoadProgress) => void;
};

export function createInferenceClient(): InferenceClient {
  const worker = new Worker(new URL('./inference-worker.ts', import.meta.url), { type: 'module' });
  const pendingAnswers = new Map<number, PromiseWithResolvers<ModelAnswer>>();
  let pendingLoad: PendingLoad | null = null;
  let pendingUnload: PromiseWithResolvers<void> | null = null;
  let nextRequestId = 0;

  function send(request: InferenceWorkerRequest): void {
    worker.postMessage(request);
  }

  function settleLoad(settle: (pending: PendingLoad) => void): void {
    const pending = pendingLoad;
    pendingLoad = null;
    if (pending) {
      settle(pending);
    }
  }

  function settleUnload(settle: (pending: PromiseWithResolvers<void>) => void): void {
    const pending = pendingUnload;
    pendingUnload = null;
    if (pending) {
      settle(pending);
    }
  }

  function settleAnswer(
    requestId: number,
    settle: (pending: PromiseWithResolvers<ModelAnswer>) => void
  ): void {
    const pending = pendingAnswers.get(requestId);
    pendingAnswers.delete(requestId);
    if (pending) {
      settle(pending);
    }
  }

  function rejectAllPending(error: Error): void {
    settleLoad((pending) => pending.reject(error));
    settleUnload((pending) => pending.reject(error));
    for (const requestId of [...pendingAnswers.keys()]) {
      settleAnswer(requestId, (pending) => pending.reject(error));
    }
  }

  worker.addEventListener('message', (event: MessageEvent<InferenceWorkerResponse>) => {
    const response = event.data;
    switch (response.type) {
      case 'load-progress':
        pendingLoad?.onProgress(response.progress);
        break;
      case 'loaded':
        settleLoad((pending) => pending.resolve(response.report));
        break;
      case 'load-failed':
        settleLoad((pending) => pending.reject(new Error(response.message)));
        break;
      case 'scored':
        settleAnswer(response.requestId, (pending) => pending.resolve(response.answer));
        break;
      case 'score-failed':
        settleAnswer(response.requestId, (pending) => pending.reject(new Error(response.message)));
        break;
      case 'unloaded':
        settleUnload((pending) => pending.resolve());
        break;
      case 'unload-failed':
        settleUnload((pending) => pending.reject(new Error(response.message)));
        break;
    }
  });

  worker.addEventListener('error', (event) => {
    rejectAllPending(new Error(event.message || 'The inference worker failed.'));
  });

  return {
    loadModel(modelId, device, onProgress) {
      if (pendingLoad) {
        return Promise.reject(new Error('A model is already loading.'));
      }
      const pending = { ...Promise.withResolvers<ModelLoadReport>(), onProgress };
      pendingLoad = pending;
      send({ type: 'load', modelId, device });
      return pending.promise;
    },

    answerQuestion(question) {
      const requestId = nextRequestId++;
      const pending = Promise.withResolvers<ModelAnswer>();
      pendingAnswers.set(requestId, pending);
      send({ type: 'score', requestId, question });
      return pending.promise;
    },

    unloadModel() {
      if (pendingUnload) {
        return pendingUnload.promise;
      }
      const pending = Promise.withResolvers<void>();
      pendingUnload = pending;
      send({ type: 'unload' });
      return pending.promise;
    },

    terminate() {
      worker.terminate();
      rejectAllPending(new Error('The inference worker was terminated.'));
    }
  };
}
